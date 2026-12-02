import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.authentication.models import User
from app.core.database import get_db
from app.core.rbac import require_customer
from app.customers.models import Address, WishlistItem
from app.customers.schemas import (
    AddressIn,
    AddressOut,
    ProfileOut,
    ProfileUpdate,
    WishlistAddIn,
    WishlistItemOut,
)
from app.products.models import Product, ProductVariant

router = APIRouter(prefix="/customers", tags=["Customer"])


async def _current_user(db: AsyncSession, current_user: dict) -> User:
    user = (await db.execute(select(User).where(User.id == uuid.UUID(current_user["user_id"])))).scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return user


async def _get_owned_address(db: AsyncSession, user_id: uuid.UUID, address_id: uuid.UUID) -> Address:
    address = (
        await db.execute(select(Address).where(Address.id == address_id, Address.user_id == user_id))
    ).scalar_one_or_none()
    if address is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Address not found.")
    return address


# ── Profile ───────────────────────────────────────────────────────────────────

@router.get("/profile", response_model=ProfileOut, summary="Get customer profile")
async def get_profile(
    current_user: dict = Depends(require_customer),
    db: AsyncSession = Depends(get_db),
):
    return await _current_user(db, current_user)


@router.put("/profile", response_model=ProfileOut, summary="Update customer profile")
async def update_profile(
    body: ProfileUpdate,
    current_user: dict = Depends(require_customer),
    db: AsyncSession = Depends(get_db),
):
    user = await _current_user(db, current_user)

    if body.email and body.email != user.email:
        taken = (await db.execute(select(User).where(User.email == body.email))).scalar_one_or_none()
        if taken:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This email is already in use.")
        user.email = body.email

    if body.full_name is not None:
        user.full_name = body.full_name

    await db.commit()
    await db.refresh(user)
    return user


# ── Addresses ─────────────────────────────────────────────────────────────────

@router.get("/addresses", response_model=list[AddressOut], summary="List addresses")
async def list_addresses(
    current_user: dict = Depends(require_customer),
    db: AsyncSession = Depends(get_db),
):
    uid = uuid.UUID(current_user["user_id"])
    result = await db.execute(
        select(Address).where(Address.user_id == uid).order_by(Address.is_default.desc(), Address.created_at)
    )
    return result.scalars().all()


@router.post("/addresses", response_model=AddressOut, status_code=status.HTTP_201_CREATED, summary="Add address")
async def create_address(
    body: AddressIn,
    current_user: dict = Depends(require_customer),
    db: AsyncSession = Depends(get_db),
):
    uid = uuid.UUID(current_user["user_id"])
    existing_count = len((await db.execute(select(Address.id).where(Address.user_id == uid))).all())
    make_default = body.is_default or existing_count == 0

    if make_default:
        await db.execute(update(Address).where(Address.user_id == uid).values(is_default=False))

    address = Address(
        id=uuid.uuid4(),
        user_id=uid,
        **body.model_dump(exclude={"is_default"}),
        is_default=make_default,
    )
    db.add(address)
    await db.commit()
    await db.refresh(address)
    return address


@router.put("/addresses/{address_id}", response_model=AddressOut, summary="Update address")
async def update_address(
    address_id: uuid.UUID,
    body: AddressIn,
    current_user: dict = Depends(require_customer),
    db: AsyncSession = Depends(get_db),
):
    uid = uuid.UUID(current_user["user_id"])
    address = await _get_owned_address(db, uid, address_id)

    if body.is_default:
        await db.execute(update(Address).where(Address.user_id == uid).values(is_default=False))

    for field, value in body.model_dump(exclude={"is_default"}).items():
        setattr(address, field, value)
    address.is_default = body.is_default
    await db.commit()
    await db.refresh(address)
    return address


@router.delete("/addresses/{address_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete address")
async def delete_address(
    address_id: uuid.UUID,
    current_user: dict = Depends(require_customer),
    db: AsyncSession = Depends(get_db),
):
    uid = uuid.UUID(current_user["user_id"])
    address = await _get_owned_address(db, uid, address_id)
    await db.delete(address)
    await db.commit()


# ── Wishlist ──────────────────────────────────────────────────────────────────

@router.get("/wishlist", response_model=list[WishlistItemOut], summary="List wishlist")
async def list_wishlist(
    current_user: dict = Depends(require_customer),
    db: AsyncSession = Depends(get_db),
):
    uid = uuid.UUID(current_user["user_id"])
    result = await db.execute(
        select(WishlistItem, ProductVariant, Product)
        .join(ProductVariant, ProductVariant.id == WishlistItem.variant_id)
        .join(Product, Product.id == ProductVariant.product_id)
        .where(WishlistItem.user_id == uid, Product.is_active.is_(True))
        .order_by(WishlistItem.created_at.desc())
    )
    return [
        WishlistItemOut(
            variant_id=variant.id,
            product_id=product.id,
            product_name=product.name,
            price=float(product.price),
            image_url=(product.image_urls or [None])[0],
            size=variant.size,
            color=variant.color,
            in_stock=variant.stock_qty > 0,
        )
        for _, variant, product in result.all()
    ]


@router.post("/wishlist", status_code=status.HTTP_201_CREATED, summary="Add variant to wishlist")
async def add_to_wishlist(
    body: WishlistAddIn,
    current_user: dict = Depends(require_customer),
    db: AsyncSession = Depends(get_db),
):
    uid = uuid.UUID(current_user["user_id"])

    variant = (
        await db.execute(
            select(ProductVariant)
            .join(Product, Product.id == ProductVariant.product_id)
            .where(ProductVariant.id == body.variant_id, Product.is_active.is_(True))
        )
    ).scalar_one_or_none()
    if variant is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product variant not found.")

    already = (
        await db.execute(
            select(WishlistItem).where(WishlistItem.user_id == uid, WishlistItem.variant_id == body.variant_id)
        )
    ).scalar_one_or_none()
    if already is None:
        db.add(WishlistItem(id=uuid.uuid4(), user_id=uid, variant_id=body.variant_id))
        await db.commit()
    return {"message": "Added to wishlist."}


@router.delete("/wishlist/{variant_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Remove from wishlist")
async def remove_from_wishlist(
    variant_id: uuid.UUID,
    current_user: dict = Depends(require_customer),
    db: AsyncSession = Depends(get_db),
):
    uid = uuid.UUID(current_user["user_id"])
    item = (
        await db.execute(
            select(WishlistItem).where(WishlistItem.user_id == uid, WishlistItem.variant_id == variant_id)
        )
    ).scalar_one_or_none()
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not in wishlist.")
    await db.delete(item)
    await db.commit()
