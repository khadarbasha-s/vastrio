import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import require_any_user
from app.products.models import Category, Product, ProductVariant
from app.products.schemas import (
    CategoryOut,
    ProductDetailOut,
    ProductPageOut,
    ProductSummaryOut,
)

router = APIRouter(tags=["Products"])

SORT_OPTIONS = {
    "newest": (Product.created_at.desc(),),
    "price_asc": (Product.price.asc(), Product.created_at.desc()),
    "price_desc": (Product.price.desc(), Product.created_at.desc()),
}


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _to_summary(product: Product) -> ProductSummaryOut:
    return ProductSummaryOut(
        id=product.id,
        name=product.name,
        brand=product.brand,
        mrp=float(product.mrp) if product.mrp is not None else None,
        price=float(product.price),
        image_urls=product.image_urls or [],
        category_id=product.category_id,
        in_stock=any(v.stock_qty > 0 for v in product.variants),
    )


def _to_detail(product: Product) -> ProductDetailOut:
    summary = _to_summary(product)
    return ProductDetailOut(
        **summary.model_dump(),
        description=product.description,
        material=product.material,
        care_instructions=product.care_instructions,
        dispatch_days=product.dispatch_days,
        variants=product.variants,
    )


@router.get("/categories", response_model=list[CategoryOut], summary="List categories")
async def list_categories(
    _: dict = Depends(require_any_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Category).order_by(Category.name))
    return result.scalars().all()


@router.get("/products", response_model=ProductPageOut, summary="List products with filters")
async def list_products(
    category: str | None = Query(default=None, max_length=120),
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    size: str | None = Query(default=None, max_length=20),
    color: str | None = Query(default=None, max_length=50),
    sort: str = Query(default="newest", pattern="^(newest|price_asc|price_desc)$"),
    page: int = Query(default=1, ge=1, le=1000),
    page_size: int = Query(default=20, ge=1, le=50),
    _: dict = Depends(require_any_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Product).where(Product.is_active.is_(True))

    if category:
        query = query.join(Category, Category.id == Product.category_id).where(Category.slug == category)
    if min_price is not None:
        query = query.where(Product.price >= min_price)
    if max_price is not None:
        query = query.where(Product.price <= max_price)
    if size or color:
        variant_conditions = [ProductVariant.stock_qty > 0]
        if size:
            variant_conditions.append(ProductVariant.size == size)
        if color:
            variant_conditions.append(ProductVariant.color == color)
        query = query.where(Product.variants.any(and_(*variant_conditions)))

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar_one()

    query = query.order_by(*SORT_OPTIONS[sort]).offset((page - 1) * page_size).limit(page_size)
    products = (await db.execute(query)).scalars().unique().all()

    return ProductPageOut(
        items=[_to_summary(p) for p in products],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/products/search", response_model=ProductPageOut, summary="Search products by name")
async def search_products(
    q: str = Query(min_length=2, max_length=100),
    page: int = Query(default=1, ge=1, le=1000),
    page_size: int = Query(default=20, ge=1, le=50),
    _: dict = Depends(require_any_user),
    db: AsyncSession = Depends(get_db),
):
    term = q.strip()
    if len(term) < 2:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Search term is too short.")

    query = select(Product).where(
        Product.is_active.is_(True),
        Product.name.ilike(f"%{_escape_like(term)}%", escape="\\"),
    )
    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar_one()
    query = query.order_by(*SORT_OPTIONS["newest"]).offset((page - 1) * page_size).limit(page_size)
    products = (await db.execute(query)).scalars().unique().all()

    return ProductPageOut(
        items=[_to_summary(p) for p in products],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/products/{product_id}", response_model=ProductDetailOut, summary="Product detail with variants")
async def get_product(
    product_id: uuid.UUID,
    _: dict = Depends(require_any_user),
    db: AsyncSession = Depends(get_db),
):
    product = (
        await db.execute(select(Product).where(Product.id == product_id, Product.is_active.is_(True)))
    ).scalar_one_or_none()
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return _to_detail(product)
