"""add sellers table and products.seller_id

Revision ID: 004
Revises: 003
Create Date: 2025-11-27
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "004"
down_revision = "003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())

    if not inspector.has_table("sellers"):
        op.create_table(
            "sellers",
            sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
            sa.Column("user_id", postgresql.UUID(as_uuid=True),
                      sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("business_name", sa.String(150), nullable=False),
            sa.Column("shop_name", sa.String(100), nullable=False),
            sa.Column("shop_description", sa.Text(), nullable=False),
            sa.Column("gst_number", sa.String(15), nullable=True),
            sa.Column("pan_number", sa.String(10), nullable=True),
            sa.Column("address_line1", sa.String(200), nullable=False),
            sa.Column("city", sa.String(100), nullable=False),
            sa.Column("state", sa.String(100), nullable=False),
            sa.Column("pincode", sa.String(6), nullable=False),
            sa.Column("status", sa.String(20), nullable=False),
            sa.Column("rejection_reason", sa.String(300), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.UniqueConstraint("user_id", name="uq_sellers_user_id"),
        )
        op.create_index("ix_sellers_status", "sellers", ["status"])

    product_columns = {c["name"] for c in inspector.get_columns("products")}
    if "seller_id" not in product_columns:
        op.add_column("products", sa.Column("seller_id", postgresql.UUID(as_uuid=True), nullable=True))
        op.create_foreign_key(
            "fk_products_seller_id", "products", "sellers", ["seller_id"], ["id"], ondelete="RESTRICT"
        )
        op.create_index("ix_products_seller_id", "products", ["seller_id"])


def downgrade() -> None:
    op.drop_index("ix_products_seller_id", table_name="products")
    op.drop_constraint("fk_products_seller_id", "products", type_="foreignkey")
    op.drop_column("products", "seller_id")
    op.drop_index("ix_sellers_status", table_name="sellers")
    op.drop_table("sellers")
