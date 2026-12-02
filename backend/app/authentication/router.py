import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.core.redis import get_redis
from app.authentication.captcha import verify_recaptcha
from app.authentication.schemas import (
    AdminLoginSchema,
    LoginSchema,
    RegisterSchema,
    RefreshTokenSchema,
    RequestOTPSchema,
    TokenResponseSchema,
    UserResponseSchema,
    VerifyOTPSchema,
)
from app.authentication.service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _client_ip(request: Request) -> str | None:
    return request.client.host if request.client else None


# ── Register ──────────────────────────────────────────────────────────────────

@router.post(
    "/register",
    response_model=TokenResponseSchema,
    summary="Register a new user",
    description="Creates a new account with mobile, email, password and role. reCAPTCHA required.",
)
async def register(
    body: RegisterSchema,
    request: Request,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    client_ip = request.client.host if request.client else None
    await verify_recaptcha(body.captcha_token, client_ip)
    service = AuthService(db, redis)
    return await service.register(body.mobile, body.email, body.password, body.role)


# ── Login ─────────────────────────────────────────────────────────────────────

@router.post(
    "/login",
    response_model=TokenResponseSchema,
    summary="Login with mobile + password",
    description="Authenticates with mobile number and password.",
)
async def login(
    body: LoginSchema,
    request: Request,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    service = AuthService(db, redis)
    return await service.login(body.mobile, body.password, _client_ip(request))


# ── Admin Login ───────────────────────────────────────────────────────────────

@router.post(
    "/admin-login",
    response_model=TokenResponseSchema,
    summary="Admin portal login",
    description="Login for ROLE_ADMIN only.",
)
async def admin_login(
    body: AdminLoginSchema,
    request: Request,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    service = AuthService(db, redis)
    return await service.admin_login(body.mobile, body.password, _client_ip(request))


# ── OTP (kept for production SMS flow) ───────────────────────────────────────

@router.post("/request-otp", summary="Request OTP via SMS")
async def request_otp(
    body: RequestOTPSchema,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    service = AuthService(db, redis)
    return await service.send_otp(body.mobile, body.role)


@router.post("/verify-otp", response_model=TokenResponseSchema, summary="Verify OTP")
async def verify_otp(
    body: VerifyOTPSchema,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    service = AuthService(db, redis)
    return await service.verify_otp(body.mobile, body.otp)


# ── Token management ──────────────────────────────────────────────────────────

@router.post("/refresh", response_model=TokenResponseSchema, summary="Refresh access token")
async def refresh_tokens(
    body: RefreshTokenSchema,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    service = AuthService(db, redis)
    return await service.refresh_tokens(body.refresh_token)


@router.post("/logout", summary="Logout")
async def logout(
    body: RefreshTokenSchema,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    service = AuthService(db, redis)
    await service.logout(body.refresh_token)
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserResponseSchema, summary="Get current user")
async def get_me(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = AuthService(db, None)
    user = await service.get_user_by_id(current_user["user_id"])
    return user
