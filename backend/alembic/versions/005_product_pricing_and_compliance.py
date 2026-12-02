"""add MRP, brand, GST, HSN and product detail fields

Revision ID: 005
Revises: 004
Create Date: 2025-12-01
"""
from alembic import op
import sqlalchemy as sa

revision = "005"
down_revision = "004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("products", sa.Column("mrp", sa.Numeric(10, 2), nullable=True))
    op.add_column("products", sa.Column("brand", sa.String(100), nullable=True))
    op.add_column("products", sa.Column("gst_rate", sa.Integer(), nullable=True))
    op.add_column("products", sa.Column("hsn_code", sa.String(8), nullable=True))
    op.add_column("products", sa.Column("material", sa.String(100), nullable=True))
    op.add_column("products", sa.Column("care_instructions", sa.Text(), nullable=True))
    op.add_column("products", sa.Column("dispatch_days", sa.Integer(), nullable=True))
    op.execute("UPDATE products SET mrp = price WHERE mrp IS NULL")


def downgrade() -> None:
    for col in ["dispatch_days", "care_instructions", "material", "hsn_code", "gst_rate", "brand", "mrp"]:
        op.drop_column("products", col)
