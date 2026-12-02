import uuid

from pydantic import BaseModel, ConfigDict


class VariantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    size: str
    color: str
    sku: str
    stock_qty: int


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str


class ProductSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    brand: str | None = None
    mrp: float | None = None
    price: float
    image_urls: list[str]
    category_id: uuid.UUID
    in_stock: bool


class ProductDetailOut(ProductSummaryOut):
    description: str
    material: str | None = None
    care_instructions: str | None = None
    dispatch_days: int | None = None
    variants: list[VariantOut]


class ProductPageOut(BaseModel):
    items: list[ProductSummaryOut]
    total: int
    page: int
    page_size: int
