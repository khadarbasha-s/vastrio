import json
import uuid
from datetime import datetime, timedelta, timezone

import redis.asyncio as aioredis
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from twilio.rest import Client as TwilioClient
from twilio.base.exceptions import TwilioRestException

from app.core.config import settings
from passlib.context import CryptContext

from app.core.security import (
    create_access_token,
    create_refresh_token,
    generate_otp,
    hash_secret,
    verify_hash,
)

_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

LOGIN_WINDOW_SECONDS = 15 * 60
LOGIN_LOCK_SECONDS = 15 * 60
LOGIN_MAX_FAILURES_PER_MOBILE = 5
LOGIN_MAX_FAILURES_PER_IP = 30
from app.authentication.models import RefreshToken, User


class AuthService:
    def __init__(self, db: AsyncSession, redis: aioredis.Redis) -> None:
        self.db = db
        self.redis = redis

    # ── OTP ──────────────────────────────────────────────────────────────────

    def _otp_key(self, mobile: str) -> str:
        return f"otp:{mobile}"

    def _attempt_key(self, mobile: str) -> str:
        return f"otp_attempts:{mobile}"

    async def send_otp(self, mobile: str, role: str) -> dict:
        attempt_key = self._attempt_key(mobile)
        attempts = await self.redis.get(attempt_key)
        if attempts and int(attempts) >= settings.OTP_MAX_ATTEMPTS:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many OTP attempts. Please wait 5 minutes before trying again.",
            )

        otp = generate_otp()
        payload = json.dumps({"otp_hash": hash_secret(otp), "role": role})
        ttl = settings.OTP_EXPIRE_MINUTES * 60

        await self.redis.setex(self._otp_key(mobile), ttl, payload)

        # In development the OTP is returned directly — never in production
        if settings.DEBUG:
            return {"message": "OTP sent (dev mode)", "otp": otp}

        # Production: dispatch via SMS provider
        await self._send_sms(mobile, otp)
        return {"message": "OTP sent to your registered mobile number."}

    async def _send_sms(self, mobile: str, otp: str) -> None:
        """Send OTP via Twilio SMS. Runs synchronous Twilio client in thread pool."""
        if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN:
            # Credentials not configured — skip silently in dev if DEBUG=True
            if settings.DEBUG:
                return
            raise HTTPException(
                status_code=500,
                detail="SMS service is not configured. Contact support.",
            )
        try:
            client = TwilioClient(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
            client.messages.create(
                body=f"Your Fashion Marketplace OTP is {otp}. Valid for {settings.OTP_EXPIRE_MINUTES} minutes. Do not share this with anyone.",
                from_=settings.TWILIO_FROM_NUMBER,
                to=mobile,
            )
        except TwilioRestException as e:
            # Log the error but don't expose Twilio internals to the client
            print(f"[Twilio ERROR] {e.code}: {e.msg}")
            raise HTTPException(
                status_code=503,
                detail="Failed to send OTP. Please try again in a moment.",
            )

    async def verify_otp(self, mobile: str, otp: str) -> dict:
        otp_key = self._otp_key(mobile)
        attempt_key = self._attempt_key(mobile)

        raw = await self.redis.get(otp_key)
        if not raw:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="OTP has expired or was not requested. Please request a new OTP.",
            )

        data = json.loads(raw)

        if not verify_hash(otp, data["otp_hash"]):
            # Increment failure count — locks after OTP_MAX_ATTEMPTS wrong tries
            pipe = self.redis.pipeline()
            pipe.incr(attempt_key)
            pipe.expire(attempt_key, settings.OTP_EXPIRE_MINUTES * 60)
            await pipe.execute()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Incorrect OTP. Please try again.",
            )

        # Valid OTP — delete immediately (single-use)
        pipe = self.redis.pipeline()
        pipe.delete(otp_key)
        pipe.delete(attempt_key)
        await pipe.execute()

        user = await self._get_or_create_user(mobile, data["role"])
        return await self._issue_tokens(user)

    # ── User ─────────────────────────────────────────────────────────────────

    async def _get_or_create_user(self, mobile: str, role: str) -> User:
        result = await self.db.execute(select(User).where(User.mobile == mobile))
        user = result.scalar_one_or_none()

        if user is None:
            user = User(
                id=uuid.uuid4(),
                mobile=mobile,
                role=role,
                is_verified=True,
                is_active=True,
            )
            self.db.add(user)
            await self.db.commit()
            await self.db.refresh(user)
        elif not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account has been deactivated. Please contact support.",
            )

        return user

    async def get_user_by_id(self, user_id: str) -> User:
        result = await self.db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        return user

    # ── Tokens ───────────────────────────────────────────────────────────────

    async def _issue_tokens(self, user: User) -> dict:
        access_token = create_access_token(str(user.id), user.role)
        raw_refresh = create_refresh_token()

        expires_at = datetime.now(timezone.utc) + timedelta(
            days=settings.REFRESH_TOKEN_EXPIRE_DAYS
        )
        rt = RefreshToken(
            id=uuid.uuid4(),
            user_id=user.id,
            token_hash=hash_secret(raw_refresh),
            expires_at=expires_at,
        )
        self.db.add(rt)
        await self.db.commit()

        return {
            "access_token": access_token,
            "refresh_token": raw_refresh,
            "token_type": "bearer",
            "role": user.role,
        }

    async def refresh_tokens(self, raw_refresh: str) -> dict:
        token_hash = hash_secret(raw_refresh)
        result = await self.db.execute(
            select(RefreshToken).where(
                RefreshToken.token_hash == token_hash,
                RefreshToken.is_revoked == False,  # noqa: E712
            )
        )
        rt = result.scalar_one_or_none()

        if rt is None or rt.expires_at < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token is invalid or has expired. Please log in again.",
            )

        # Rotate: revoke old token before issuing new one
        rt.is_revoked = True
        await self.db.commit()

        result = await self.db.execute(select(User).where(User.id == rt.user_id))
        user = result.scalar_one()

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is deactivated.",
            )

        return await self._issue_tokens(user)

    # ── Password Auth ─────────────────────────────────────────────────────────

    async def register(self, mobile: str, email: str | None, password: str, role: str) -> dict:
        """Register a new user with mobile + password."""
        result = await self.db.execute(select(User).where(User.mobile == mobile))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this mobile number already exists.",
            )
        if email:
            result = await self.db.execute(select(User).where(User.email == email))
            if result.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="An account with this email address already exists.",
                )
        user = User(
            id=uuid.uuid4(),
            mobile=mobile,
            email=email,
            password_hash=_pwd_ctx.hash(password),
            role=role,
            is_active=True,
            is_verified=True,
        )
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return await self._issue_tokens(user)

    async def _password_login(self, mobile: str, password: str, client_ip: str | None) -> User:
        await self._assert_not_locked(mobile, client_ip)

        result = await self.db.execute(select(User).where(User.mobile == mobile))
        user = result.scalar_one_or_none()

        if not user or not user.password_hash or not _pwd_ctx.verify(password, user.password_hash):
            await self._record_failure(mobile, client_ip)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect mobile number or password.",
            )
        await self.redis.delete(self._fail_key("mobile", mobile))
        return user

    async def login(self, mobile: str, password: str, client_ip: str | None = None) -> dict:
        user = await self._password_login(mobile, password, client_ip)
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account has been deactivated. Please contact support.",
            )
        return await self._issue_tokens(user)

    async def admin_login(self, mobile: str, password: str, client_ip: str | None = None) -> dict:
        user = await self._password_login(mobile, password, client_ip)
        if user.role != "ROLE_ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. This portal is for administrators only.",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is deactivated.",
            )
        return await self._issue_tokens(user)

    def _fail_key(self, scope: str, value: str) -> str:
        return f"login_fail:{scope}:{value}"

    def _lock_key(self, scope: str, value: str) -> str:
        return f"login_lock:{scope}:{value}"

    def _limits(self, mobile: str, client_ip: str | None) -> list[tuple[str, str, int]]:
        return [
            ("mobile", mobile, LOGIN_MAX_FAILURES_PER_MOBILE),
            ("ip", client_ip or "unknown", LOGIN_MAX_FAILURES_PER_IP),
        ]

    async def _assert_not_locked(self, mobile: str, client_ip: str | None) -> None:
        for scope, value, _ in self._limits(mobile, client_ip):
            if await self.redis.exists(self._lock_key(scope, value)):
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many failed login attempts. Please try again in 15 minutes.",
                )

    async def _record_failure(self, mobile: str, client_ip: str | None) -> None:
        for scope, value, limit in self._limits(mobile, client_ip):
            fail_key = self._fail_key(scope, value)
            count = await self.redis.incr(fail_key)
            if count == 1:
                await self.redis.expire(fail_key, LOGIN_WINDOW_SECONDS)
            if count >= limit:
                await self.redis.setex(self._lock_key(scope, value), LOGIN_LOCK_SECONDS, "1")
                await self.redis.delete(fail_key)

    async def captcha_login(self, mobile: str, role: str) -> dict:
        """Legacy dev-mode login kept for backward compatibility."""
        user = await self._get_or_create_user(mobile, role)
        return await self._issue_tokens(user)

    async def logout(self, raw_refresh: str) -> None:
        token_hash = hash_secret(raw_refresh)
        result = await self.db.execute(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        )
        rt = result.scalar_one_or_none()
        if rt and not rt.is_revoked:
            rt.is_revoked = True
            await self.db.commit()
