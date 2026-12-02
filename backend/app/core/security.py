import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_secret(value: str) -> str:
    """SHA-256 hash — used for OTPs and refresh tokens (not passwords)."""
    return hashlib.sha256(value.encode()).hexdigest()


def verify_hash(plain: str, hashed: str) -> bool:
    return hash_secret(plain) == hashed


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(user_id: str, role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    payload: dict[str, Any] = {
        "sub": user_id,
        "role": role,
        "exp": expire,
        "type": "access",
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    # jose rejects "alg: none" by default — explicit allowlist keeps it safe
    payload = jwt.decode(
        token,
        settings.SECRET_KEY,
        algorithms=[settings.ALGORITHM],  # only HS256 accepted
    )
    if payload.get("type") != "access":
        raise JWTError("Invalid token type")
    return payload


def create_refresh_token() -> str:
    """Cryptographically random 64-byte URL-safe token."""
    return secrets.token_urlsafe(64)


def generate_otp() -> str:
    """6-digit OTP using cryptographically secure random."""
    return str(secrets.randbelow(900_000) + 100_000)
