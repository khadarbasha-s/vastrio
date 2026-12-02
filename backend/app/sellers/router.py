import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.media import PRODUCT_MEDIA_DIR
from app.core.rbac import require_seller
from app.products.models import Category, Product, ProductVariant
from app.products.schemas import VariantOut
from app.sellers.models import SELLER_APPROVED, SELLER_REJECTED, Seller
from app.sellers.schemas import (
    InventoryRowOut,
    ProductImageOut,
    ProductCreateIn,
    ProductUpdateIn,
    SellerProductOut,
    SellerProfileOut,
    SellerProfileUpdate,
    SellerRegisterIn,
    StockUpdateIn,
    VariantCreateIn,
)

router = APIRouter(prefix="/sellers", tags=["Seller"])

LOW_STOCK_THRESHOLD = 5
MAX_IMAGE_BYTES = 5 * 1024 * 1024


async def _get_seller(db: AsyncSession, current_user: dict) -> Seller:
    uid = uuid.UUID(current_user["user_id"])
    seller = (await db.execute(select(Seller).where(Seller.user_id == uid))).scalar_one_or_none()
    if seller is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Seller profile not found. Complete seller registration first.",
        )
    return seller


def _require_approved(seller: Seller) -> None:
    if seller.status == SELLER_APPROVED:
        return
    if seller.status == SELLER_REJECTED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Your seller application was rejected: {seller.rejection_reason or 'no reason given'}",
        )
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Your seller account is awaiting admin approval.",
    )


async def _get_owned_product(db: AsyncSession, seller: Seller, product_id: uuid.UUID) -> Product:
    product = (
        await db.execute(select(Product).where(Product.id == product_id, Product.seller_id == seller.id))
    ).scalar_one_or_none()
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return product


async def _ensure_category(db: AsyncSession, category_id: uuid.UUID) -> None:
    exists = (await db.execute(select(Category.id).where(Category.id == category_id))).scalar_one_or_none()
    if exists is None:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Unknown category.")


def _sku(seller: Seller) -> str:
    return f"VST-{str(seller.id)[:4].upper()}-{uuid.uuid4().hex[:8].upper()}"


def _detect_image_extension(head: bytes) -> str | None:
    if head.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return ".webp"
    return None


def _check_prices(price, mrp) -> None:
    if price is not None and mrp is not None and float(price) > float(mrp):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Selling price cannot be more than MRP.",
        )


def _to_product_out(product: Product) -> SellerProductOut:
    return SellerProductOut(
        id=product.id,
        name=product.name,
        brand=product.brand,
        description=product.description,
        mrp=float(product.mrp) if product.mrp is not None else None,
        price=float(product.price),
        gst_rate=product.gst_rate,
        hsn_code=product.hsn_code,
        material=product.material,
        care_instructions=product.care_instructions,
        dispatch_days=product.dispatch_days,
        image_urls=product.image_urls or [],
        category_id=product.category_id,
        is_active=product.is_active,
        variants=[VariantOut.model_validate(v) for v in product.variants],
    )


# ── Seller profile ────────────────────────────────────────────────────────────

@router.post("/register", response_model=SellerProfileOut, status_code=status.HTTP_201_CREATED,
             summary="Submit seller business details for approval")
async def register_seller(
    body: SellerRegisterIn,
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    uid = uuid.UUID(current_user["user_id"])
    existing = (await db.execute(select(Seller).where(Seller.user_id == uid))).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Seller profile already exists.")

    seller = Seller(id=uuid.uuid4(), user_id=uid, **body.model_dump())
    db.add(seller)
    await db.commit()
    await db.refresh(seller)
    return seller


@router.get("/profile", response_model=SellerProfileOut, summary="Get seller profile")
async def get_profile(
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    return await _get_seller(db, current_user)


@router.put("/profile", response_model=SellerProfileOut, summary="Update shop profile")
async def update_profile(
    body: SellerProfileUpdate,
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    seller = await _get_seller(db, current_user)
    for field, value in body.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(seller, field, value)
    await db.commit()
    await db.refresh(seller)
    return seller


# ── Uploads ───────────────────────────────────────────────────────────────────

@router.post("/uploads/product-image", response_model=ProductImageOut,
             status_code=status.HTTP_201_CREATED, summary="Upload a product photo")
async def upload_product_image(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    seller = await _get_seller(db, current_user)
    _require_approved(seller)

    data = await file.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="Image must be 5 MB or smaller.")
    extension = _detect_image_extension(data[:12])
    if extension is None:
        raise HTTPException(status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Only JPEG, PNG or WebP images are allowed.")

    filename = f"{uuid.uuid4().hex}{extension}"
    (PRODUCT_MEDIA_DIR / filename).write_bytes(data)
    return ProductImageOut(url=f"{settings.PUBLIC_BASE_URL.rstrip('/')}/media/products/{filename}")


# ── Products ──────────────────────────────────────────────────────────────────

@router.get("/products", response_model=list[SellerProductOut], summary="List my products")
async def list_products(
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    seller = await _get_seller(db, current_user)
    result = await db.execute(
        select(Product).where(Product.seller_id == seller.id).order_by(Product.created_at.desc())
    )
    return [_to_product_out(p) for p in result.scalars().all()]


@router.post("/products", response_model=SellerProductOut, status_code=status.HTTP_201_CREATED,
             summary="Create a product with variants")
async def create_product(
    body: ProductCreateIn,
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    seller = await _get_seller(db, current_user)
    _require_approved(seller)
    await _ensure_category(db, body.category_id)

    product = Product(
        id=uuid.uuid4(),
        seller_id=seller.id,
        name=body.name,
        brand=body.brand,
        description=body.description,
        category_id=body.category_id,
        mrp=body.mrp,
        price=body.price,
        gst_rate=body.gst_rate,
        hsn_code=body.hsn_code,
        material=body.material,
        care_instructions=body.care_instructions or None,
        dispatch_days=body.dispatch_days,
        image_urls=body.image_urls,
        is_active=True,
    )
    for v in body.variants:
        product.variants.append(
            ProductVariant(id=uuid.uuid4(), size=v.size, color=v.color, sku=_sku(seller), stock_qty=v.stock_qty)
        )
    db.add(product)
    await db.commit()
    await db.refresh(product, ["variants"])
    return _to_product_out(product)


@router.get("/products/{product_id}", response_model=SellerProductOut, summary="Get my product")
async def get_product(
    product_id: uuid.UUID,
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    seller = await _get_seller(db, current_user)
    product = await _get_owned_product(db, seller, product_id)
    return _to_product_out(product)


@router.put("/products/{product_id}", response_model=SellerProductOut, summary="Update a product")
async def update_product(
    product_id: uuid.UUID,
    body: ProductUpdateIn,
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    seller = await _get_seller(db, current_user)
    _require_approved(seller)
    product = await _get_owned_product(db, seller, product_id)

    changes = body.model_dump(exclude_unset=True)
    if "category_id" in changes and changes["category_id"] is not None:
        await _ensure_category(db, changes["category_id"])
    for field, value in changes.items():
        if value is not None:
            setattr(product, field, value)
    _check_prices(product.price, product.mrp)

    await db.commit()
    await db.refresh(product, ["variants"])
    return _to_product_out(product)


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT,
               summary="Deactivate a product")
async def deactivate_product(
    product_id: uuid.UUID,
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    seller = await _get_seller(db, current_user)
    product = await _get_owned_product(db, seller, product_id)
    product.is_active = False
    await db.commit()


@router.post("/products/{product_id}/variants", response_model=SellerProductOut,
             status_code=status.HTTP_201_CREATED, summary="Add a size/color variant")
async def add_variant(
    product_id: uuid.UUID,
    body: VariantCreateIn,
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    seller = await _get_seller(db, current_user)
    _require_approved(seller)
    product = await _get_owned_product(db, seller, product_id)

    duplicate = any(
        v.size.lower() == body.size.lower() and v.color.lower() == body.color.lower()
        for v in product.variants
    )
    if duplicate:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This size and color already exists.")

    db.add(ProductVariant(
        id=uuid.uuid4(), product_id=product.id, size=body.size, color=body.color,
        sku=_sku(seller), stock_qty=body.stock_qty,
    ))
    await db.commit()
    await db.refresh(product, ["variants"])
    return _to_product_out(product)


# ── Inventory ─────────────────────────────────────────────────────────────────

@router.get("/inventory", response_model=list[InventoryRowOut], summary="All variants with stock levels")
async def list_inventory(
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    seller = await _get_seller(db, current_user)
    result = await db.execute(
        select(ProductVariant, Product)
        .join(Product, Product.id == ProductVariant.product_id)
        .where(Product.seller_id == seller.id)
        .order_by(Product.name, ProductVariant.size, ProductVariant.color)
    )
    return [
        InventoryRowOut(
            variant_id=v.id,
            product_id=p.id,
            product_name=p.name,
            product_active=p.is_active,
            size=v.size,
            color=v.color,
            sku=v.sku,
            stock_qty=v.stock_qty,
            low_stock=v.stock_qty <= LOW_STOCK_THRESHOLD,
        )
        for v, p in result.all()
    ]


@router.put("/products/{product_id}/variants/{variant_id}/stock", response_model=VariantOut,
            summary="Set stock for a variant")
async def update_stock(
    product_id: uuid.UUID,
    variant_id: uuid.UUID,
    body: StockUpdateIn,
    current_user: dict = Depends(require_seller),
    db: AsyncSession = Depends(get_db),
):
    seller = await _get_seller(db, current_user)
    _require_approved(seller)
    product = await _get_owned_product(db, seller, product_id)

    variant = next((v for v in product.variants if v.id == variant_id), None)
    if variant is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Variant not found.")

    variant.stock_qty = body.stock_qty
    await db.commit()
    await db.refresh(variant)
    return variant
