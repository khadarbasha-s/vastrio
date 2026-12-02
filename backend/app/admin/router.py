import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.authentication.models import User
from app.core.database import get_db
from app.core.rbac import require_admin
from app.products.models import Product
from app.sellers.models import SELLER_APPROVED, SELLER_PENDING, SELLER_REJECTED, Seller
from app.sellers.schemas import AdminReviewIn, AdminSellerOut

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/sellers", response_model=list[AdminSellerOut], summary="List sellers by status")
async def list_sellers(
    status_filter: str = Query(default=SELLER_PENDING, alias="status", pattern="^(PENDING|APPROVED|REJECTED)$"),
    _: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Seller, User.mobile)
        .join(User, User.id == Seller.user_id)
        .where(Seller.status == status_filter)
        .order_by(Seller.created_at)
    )
    return [
        AdminSellerOut(
            id=s.id,
            mobile=mobile,
            business_name=s.business_name,
            shop_name=s.shop_name,
            city=s.city,
            state=s.state,
            gst_number=s.gst_number,
            status=s.status,
            rejection_reason=s.rejection_reason,
        )
        for s, mobile in result.all()
    ]


@router.put("/sellers/{seller_id}/review", response_model=AdminSellerOut, summary="Approve or reject a seller")
async def review_seller(
    seller_id: uuid.UUID,
    body: AdminReviewIn,
    _: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    row = (
        await db.execute(
            select(Seller, User.mobile).join(User, User.id == Seller.user_id).where(Seller.id == seller_id)
        )
    ).one_or_none()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Seller not found.")
    seller, mobile = row

    seller.status = body.status
    seller.rejection_reason = body.reason.strip() if body.status == SELLER_REJECTED else None

    if body.status == SELLER_REJECTED:
        await db.execute(
            update(Product).where(Product.seller_id == seller.id).values(is_active=False)
        )
    await db.commit()
    await db.refresh(seller)

    return AdminSellerOut(
        id=seller.id,
        mobile=mobile,
        business_name=seller.business_name,
        shop_name=seller.shop_name,
        city=seller.city,
        state=seller.state,
        gst_number=seller.gst_number,
        status=seller.status,
        rejection_reason=seller.rejection_reason,
    )
