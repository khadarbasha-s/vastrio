import uuid
import re
from pydantic import BaseModel, field_validator, model_validator

MOBILE_RE = re.compile(r"^\+?[1-9]\d{9,14}$")
OTP_RE    = re.compile(r"^\d{6}$")
EMAIL_RE  = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

ALLOWED_REGISTRATION_ROLES = {"ROLE_CUSTOMER", "ROLE_SELLER", "ROLE_DELIVERY"}
PASSWORD_RE = re.compile(r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).{8,}$")


# ── Registration ─────────────────────────────────────────────────────────────

class RegisterSchema(BaseModel):
    mobile: str
    email: str | None = None
    password: str
    confirm_password: str
    role: str = "ROLE_CUSTOMER"
    captcha_token: str

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, v: str) -> str:
        v = v.strip()
        if not MOBILE_RE.match(v):
            raise ValueError("Invalid mobile number. Use E.164 format e.g. +919876543210")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip().lower()
        if not EMAIL_RE.match(v):
            raise ValueError("Invalid email address")
        return v

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not PASSWORD_RE.match(v):
            raise ValueError(
                "Password must be at least 8 characters and include an uppercase letter, "
                "a lowercase letter, a number, and a special character."
            )
        return v

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        if v not in ALLOWED_REGISTRATION_ROLES:
            raise ValueError(f"Role must be one of: {', '.join(ALLOWED_REGISTRATION_ROLES)}")
        return v

    @field_validator("captcha_token")
    @classmethod
    def validate_captcha_token(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("CAPTCHA token is required")
        return v.strip()

    @model_validator(mode="after")
    def passwords_match(self) -> "RegisterSchema":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self


# ── Login ────────────────────────────────────────────────────────────────────

class LoginSchema(BaseModel):
    mobile: str
    password: str

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, v: str) -> str:
        v = v.strip()
        if not MOBILE_RE.match(v):
            raise ValueError("Invalid mobile number. Use E.164 format e.g. +919876543210")
        return v


# ── Admin Login (admin panel only — no self-registration) ─────────────────────

class AdminLoginSchema(BaseModel):
    mobile: str
    password: str

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, v: str) -> str:
        return v.strip()


# ── OTP (kept for production SMS flow) ───────────────────────────────────────

class RequestOTPSchema(BaseModel):
    mobile: str
    role: str = "ROLE_CUSTOMER"

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, v: str) -> str:
        v = v.strip()
        if not MOBILE_RE.match(v):
            raise ValueError("Invalid mobile number. Use E.164 format e.g. +919876543210")
        return v

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        if v not in ALLOWED_REGISTRATION_ROLES:
            raise ValueError(f"Role must be one of: {', '.join(ALLOWED_REGISTRATION_ROLES)}")
        return v


class VerifyOTPSchema(BaseModel):
    mobile: str
    otp: str

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, v: str) -> str:
        v = v.strip()
        if not MOBILE_RE.match(v):
            raise ValueError("Invalid mobile number")
        return v

    @field_validator("otp")
    @classmethod
    def validate_otp(cls, v: str) -> str:
        v = v.strip()
        if not OTP_RE.match(v):
            raise ValueError("OTP must be exactly 6 digits")
        return v


# ── Token responses ───────────────────────────────────────────────────────────

class RefreshTokenSchema(BaseModel):
    refresh_token: str


class TokenResponseSchema(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    role: str


class UserResponseSchema(BaseModel):
    id: uuid.UUID
    mobile: str
    email: str | None
    role: str
    is_active: bool
    is_verified: bool

    model_config = {"from_attributes": True}
