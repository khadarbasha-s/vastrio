import re
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.authentication.schemas import EMAIL_RE, MOBILE_RE

PINCODE_RE = re.compile(r"^\d{6}$")


class ProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    mobile: str
    email: str | None
    full_name: str | None
    role: str


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    email: str | None = Field(default=None, max_length=255)

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, v: str | None) -> str | None:
        return v.strip() if v else v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str | None) -> str | None:
        if v is None or v.strip() == "":
            return None
        v = v.strip().lower()
        if not EMAIL_RE.match(v):
            raise ValueError("Invalid email address")
        return v


class AddressIn(BaseModel):
    label: str = Field(min_length=1, max_length=30)
    full_name: str = Field(min_length=2, max_length=100)
    phone: str
    line1: str = Field(min_length=3, max_length=200)
    line2: str | None = Field(default=None, max_length=200)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    pincode: str
    is_default: bool = False

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        v = v.strip()
        if not MOBILE_RE.match(v):
            raise ValueError("Invalid phone number. Use E.164 format e.g. +919876543210")
        return v

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, v: str) -> str:
        v = v.strip()
        if not PINCODE_RE.match(v):
            raise ValueError("Pincode must be 6 digits")
        return v


class AddressOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    label: str
    full_name: str
    phone: str
    line1: str
    line2: str | None
    city: str
    state: str
    pincode: str
    is_default: bool


class WishlistAddIn(BaseModel):
    variant_id: uuid.UUID


class WishlistItemOut(BaseModel):
    variant_id: uuid.UUID
    product_id: uuid.UUID
    product_name: str
    price: float
    image_url: str | None
    size: str
    color: str
    in_stock: bool
