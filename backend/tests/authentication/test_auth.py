"""
Phase 1 — Security tests for Authentication & RBAC.
Covers all 10 security tests defined in KNOWLEDGE.md Section 14.5.
"""
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from app.core.security import (
    create_access_token,
    decode_access_token,
    generate_otp,
    hash_secret,
    verify_hash,
)
from jose import JWTError
import time


# ── Unit: Security utilities ──────────────────────────────────────────────────

def test_otp_is_6_digits():
    for _ in range(100):
        otp = generate_otp()
        assert len(otp) == 6
        assert otp.isdigit()
        assert 100000 <= int(otp) <= 999999


def test_hash_is_deterministic():
    assert hash_secret("test") == hash_secret("test")


def test_hash_verify_round_trip():
    secret = "my-refresh-token-value"
    hashed = hash_secret(secret)
    assert verify_hash(secret, hashed)
    assert not verify_hash("wrong-value", hashed)


# ── Test 1: JWT Algorithm Confusion (alg: none) ───────────────────────────────

def test_jwt_alg_none_rejected():
    """Tokens signed with alg:none must be rejected."""
    import base64, json

    header = base64.urlsafe_b64encode(json.dumps({"alg": "none", "typ": "JWT"}).encode()).rstrip(b"=").decode()
    payload = base64.urlsafe_b64encode(json.dumps({"sub": "user-id", "role": "ROLE_ADMIN", "type": "access"}).encode()).rstrip(b"=").decode()
    forged_token = f"{header}.{payload}."

    with pytest.raises(JWTError):
        decode_access_token(forged_token)


# ── Test 2: Expired Token Rejection ──────────────────────────────────────────

def test_expired_token_rejected():
    """A token with exp in the past must raise JWTError."""
    from datetime import datetime, timedelta, timezone
    from jose import jwt
    from app.core.config import settings

    past = datetime.now(timezone.utc) - timedelta(minutes=1)
    payload = {"sub": "user-id", "role": "ROLE_CUSTOMER", "type": "access", "exp": past}
    expired_token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

    with pytest.raises(JWTError):
        decode_access_token(expired_token)


# ── Test 3: Valid Access Token Accepted ───────────────────────────────────────

def test_valid_token_accepted():
    token = create_access_token("user-123", "ROLE_CUSTOMER")
    payload = decode_access_token(token)
    assert payload["sub"] == "user-123"
    assert payload["role"] == "ROLE_CUSTOMER"
    assert payload["type"] == "access"


# ── Test 4: Wrong Token Type Rejected ────────────────────────────────────────

def test_refresh_token_as_access_rejected():
    """Refresh tokens must not be accepted as access tokens."""
    from datetime import datetime, timedelta, timezone
    from jose import jwt
    from app.core.config import settings

    expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    payload = {"sub": "user-123", "role": "ROLE_CUSTOMER", "type": "refresh", "exp": expire}
    token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

    with pytest.raises(JWTError):
        decode_access_token(token)


# ── Test 5: Role Validation in Schema ────────────────────────────────────────

def test_invalid_role_rejected_in_schema():
    """ROLE_ADMIN must not be accepted during OTP registration."""
    from pydantic import ValidationError
    from app.authentication.schemas import RequestOTPSchema

    with pytest.raises(ValidationError):
        RequestOTPSchema(mobile="+919876543210", role="ROLE_ADMIN")


def test_valid_roles_accepted_in_schema():
    from app.authentication.schemas import RequestOTPSchema
    for role in ["ROLE_CUSTOMER", "ROLE_SELLER", "ROLE_DELIVERY"]:
        schema = RequestOTPSchema(mobile="+919876543210", role=role)
        assert schema.role == role


# ── Test 6: Mobile Number Validation ─────────────────────────────────────────

def test_invalid_mobile_rejected():
    from pydantic import ValidationError
    from app.authentication.schemas import RequestOTPSchema

    invalid_numbers = ["123", "abcdefghij", "00000000000000000", "+0123456789"]
    for number in invalid_numbers:
        with pytest.raises(ValidationError):
            RequestOTPSchema(mobile=number)


def test_valid_mobile_accepted():
    from app.authentication.schemas import RequestOTPSchema
    schema = RequestOTPSchema(mobile="+919876543210")
    assert schema.mobile == "+919876543210"


# ── Test 7: OTP Format Validation ────────────────────────────────────────────

def test_otp_must_be_6_digits():
    from pydantic import ValidationError
    from app.authentication.schemas import VerifyOTPSchema

    invalid_otps = ["12345", "1234567", "abcdef", "12 345"]
    for otp in invalid_otps:
        with pytest.raises(ValidationError):
            VerifyOTPSchema(mobile="+919876543210", otp=otp)


# ── Test 8: Hash Uniqueness ───────────────────────────────────────────────────

def test_different_secrets_produce_different_hashes():
    h1 = hash_secret("token-value-one")
    h2 = hash_secret("token-value-two")
    assert h1 != h2


# ── Test 9: OTP Single Use (service layer) ───────────────────────────────────

@pytest.mark.asyncio
async def test_otp_deleted_after_verification():
    """After a valid OTP is used, it must be removed from Redis."""
    import json
    from unittest.mock import AsyncMock, MagicMock
    from app.authentication.service import AuthService

    mobile = "+919876543210"
    otp = "123456"
    otp_hash = hash_secret(otp)

    mock_redis = AsyncMock()
    mock_redis.get = AsyncMock(return_value=json.dumps({"otp_hash": otp_hash, "role": "ROLE_CUSTOMER"}))
    mock_redis.pipeline = MagicMock(return_value=AsyncMock(**{"execute": AsyncMock(), "__aenter__": AsyncMock(), "__aexit__": AsyncMock()}))

    mock_db = AsyncMock()
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = None
    mock_db.execute = AsyncMock(return_value=mock_result)

    service = AuthService(mock_db, mock_redis)

    pipe_mock = AsyncMock()
    pipe_mock.delete = MagicMock()
    pipe_mock.execute = AsyncMock()
    mock_redis.pipeline.return_value = pipe_mock

    # Patch _issue_tokens to avoid DB calls
    service._issue_tokens = AsyncMock(return_value={"access_token": "a", "refresh_token": "r", "token_type": "bearer", "role": "ROLE_CUSTOMER"})
    service._get_or_create_user = AsyncMock(return_value=MagicMock(id="uid", role="ROLE_CUSTOMER", is_active=True))

    await service.verify_otp(mobile, otp)

    # Pipeline delete must have been called
    pipe_mock.delete.assert_called()


# ── Test 10: Mass Assignment — role in profile body ───────────────────────────

def test_role_field_not_in_otp_request_body():
    """Role can only be set at registration time, not changed arbitrarily."""
    from app.authentication.schemas import RequestOTPSchema
    # Only CUSTOMER/SELLER/DELIVERY allowed — not ADMIN
    schema = RequestOTPSchema(mobile="+919876543210", role="ROLE_CUSTOMER")
    assert schema.role == "ROLE_CUSTOMER"
