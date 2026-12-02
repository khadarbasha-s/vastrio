import re
import uuid
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.config import settings
from app.products.schemas import VariantOut

GST_RATES = (0, 5, 12, 18, 28)
HSN_RE = re.compile(r"^\d{4,8}$")
GSTIN_RE = re.compile(r"^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$")
PAN_RE = re.compile(r"^[A-Z]{5}\d{4}[A-Z]$")
PINCODE_RE = re.compile(r"^\d{6}$")
URL_RE = re.compile(r"^https?://\S+$")


def _check_media_url(url: str) -> str:
    prefix = f"{settings.PUBLIC_BASE_URL.rstrip('/')}/media/products/"
    if not url.startswith(prefix) or not URL_RE.match(url):
        raise ValueError("Images must be uploaded through the app first")
    return url


def _check_pincode(v: str) -> str:
    v = v.strip()
    if not PINCODE_RE.match(v):
        raise ValueError("Pincode must be 6 digits")
    return v


def _optional_upper(v: str | None) -> str | None:
    if v is None or v.strip() == "":
        return None
    return v.strip().upper()


# ── Seller profile ────────────────────────────────────────────────────────────

class SellerRegisterIn(BaseModel):
    business_name: str = Field(min_length=2, max_length=150)
    shop_name: str = Field(min_length=2, max_length=100)
    shop_description: str = Field(default="", max_length=1000)
    gst_number: str | None = None
    pan_number: str | None = None
    address_line1: str = Field(min_length=3, max_length=200)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    pincode: str

    @field_validator("business_name", "shop_name", "address_line1", "city", "state", "shop_description")
    @classmethod
    def strip_text(cls, v: str) -> str:
        return v.strip()

    @field_validator("gst_number")
    @classmethod
    def validate_gst(cls, v: str | None) -> str | None:
        v = _optional_upper(v)
        if v is not None and not GSTIN_RE.match(v):
            raise ValueError("Invalid GST number")
        return v

    @field_validator("pan_number")
    @classmethod
    def validate_pan(cls, v: str | None) -> str | None:
        v = _optional_upper(v)
        if v is not None and not PAN_RE.match(v):
            raise ValueError("Invalid PAN number")
        return v

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, v: str) -> str:
        return _check_pincode(v)


class SellerProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    business_name: str
    shop_name: str
    shop_description: str
    gst_number: str | None
    pan_number: str | None
    address_line1: str
    city: str
    state: str
    pincode: str
    status: str
    rejection_reason: str | None


class SellerProfileUpdate(BaseModel):
    shop_name: str | None = Field(default=None, min_length=2, max_length=100)
    shop_description: str | None = Field(default=None, max_length=1000)
    address_line1: str | None = Field(default=None, min_length=3, max_length=200)
    city: str | None = Field(default=None, min_length=2, max_length=100)
    state: str | None = Field(default=None, min_length=2, max_length=100)
    pincode: str | None = None

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, v: str | None) -> str | None:
        return None if v is None else _check_pincode(v)


# ── Products ──────────────────────────────────────────────────────────────────

class VariantIn(BaseModel):
    size: str = Field(min_length=1, max_length=20)
    color: str = Field(min_length=1, max_length=50)
    stock_qty: int = Field(ge=0, le=100000)

    @field_validator("size", "color")
    @classmethod
    def strip_text(cls, v: str) -> str:
        return v.strip()


class ProductCreateIn(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    brand: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=5000)
    category_id: uuid.UUID
    mrp: Decimal = Field(gt=0, le=1000000)
    price: Decimal = Field(gt=0, le=1000000)
    gst_rate: Literal[0, 5, 12, 18, 28]
    hsn_code: str
    material: str = Field(min_length=2, max_length=100)
    care_instructions: str = Field(default="", max_length=500)
    dispatch_days: int = Field(default=3, ge=1, le=30)
    image_urls: list[str] = Field(min_length=1, max_length=6)
    variants: list[VariantIn] = Field(min_length=1, max_length=200)

    @field_validator("name", "brand", "material")
    @classmethod
    def strip_text(cls, v: str) -> str:
        return v.strip()

    @field_validator("hsn_code")
    @classmethod
    def validate_hsn(cls, v: str) -> str:
        v = v.strip()
        if not HSN_RE.match(v):
            raise ValueError("HSN code must be 4 to 8 digits")
        return v

    @field_validator("mrp", "price")
    @classmethod
    def two_decimals(cls, v: Decimal) -> Decimal:
        return v.quantize(Decimal("0.01"))

    @field_validator("image_urls")
    @classmethod
    def validate_urls(cls, v: list[str]) -> list[str]:
        return [_check_media_url(url) for url in v]

    @model_validator(mode="after")
    def check_prices_and_variants(self) -> "ProductCreateIn":
        if self.price > self.mrp:
            raise ValueError("Selling price cannot be more than MRP")
        keys = [(v.size.lower(), v.color.lower()) for v in self.variants]
        if len(keys) != len(set(keys)):
            raise ValueError("Each size and color combination can appear only once")
        return self


class ProductUpdateIn(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    brand: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=5000)
    category_id: uuid.UUID | None = None
    mrp: Decimal | None = Field(default=None, gt=0, le=1000000)
    price: Decimal | None = Field(default=None, gt=0, le=1000000)
    gst_rate: Literal[0, 5, 12, 18, 28] | None = None
    hsn_code: str | None = None
    material: str | None = Field(default=None, min_length=2, max_length=100)
    care_instructions: str | None = Field(default=None, max_length=500)
    dispatch_days: int | None = Field(default=None, ge=1, le=30)
    image_urls: list[str] | None = Field(default=None, min_length=1, max_length=6)
    is_active: bool | None = None

    @field_validator("mrp", "price")
    @classmethod
    def two_decimals(cls, v: Decimal | None) -> Decimal | None:
        return None if v is None else v.quantize(Decimal("0.01"))

    @field_validator("hsn_code")
    @classmethod
    def validate_hsn(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip()
        if not HSN_RE.match(v):
            raise ValueError("HSN code must be 4 to 8 digits")
        return v

    @field_validator("image_urls")
    @classmethod
    def validate_urls(cls, v: list[str] | None) -> list[str] | None:
        return None if v is None else [_check_media_url(url) for url in v]


class SellerProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    brand: str | None
    description: str
    mrp: float | None
    price: float
    gst_rate: int | None
    hsn_code: str | None
    material: str | None
    care_instructions: str | None
    dispatch_days: int | None
    image_urls: list[str]
    category_id: uuid.UUID
    is_active: bool
    variants: list[VariantOut]


class ProductImageOut(BaseModel):
    url: str


class VariantCreateIn(BaseModel):
    size: str = Field(min_length=1, max_length=20)
    color: str = Field(min_length=1, max_length=50)
    stock_qty: int = Field(ge=0, le=100000)

    @field_validator("size", "color")
    @classmethod
    def strip_text(cls, v: str) -> str:
        return v.strip()


class StockUpdateIn(BaseModel):
    stock_qty: int = Field(ge=0, le=100000)


class InventoryRowOut(BaseModel):
    variant_id: uuid.UUID
    product_id: uuid.UUID
    product_name: str
    product_active: bool
    size: str
    color: str
    sku: str
    stock_qty: int
    low_stock: bool


# ── Admin review ──────────────────────────────────────────────────────────────

class AdminReviewIn(BaseModel):
    status: Literal["APPROVED", "REJECTED"]
    reason: str | None = Field(default=None, max_length=300)

    @model_validator(mode="after")
    def reason_required_on_reject(self) -> "AdminReviewIn":
        if self.status == "REJECTED" and not (self.reason and self.reason.strip()):
            raise ValueError("A reason is required when rejecting a seller")
        return self


class AdminSellerOut(BaseModel):
    id: uuid.UUID
    mobile: str
    business_name: str
    shop_name: str
    city: str
    state: str
    gst_number: str | None
    status: str
    rejection_reason: str | None
