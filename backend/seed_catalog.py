"""
Seeds categories and sample products. Safe to re-run (skips existing slugs/names).
Usage:
    source venv/bin/activate
    python seed_catalog.py
"""
import asyncio
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings
from app.products.models import Category, Product, ProductVariant

CATEGORIES = [
    ("Women", "women"),
    ("Men", "men"),
    ("Footwear", "footwear"),
    ("Accessories", "accessories"),
]

SIZES_APPAREL = ["S", "M", "L", "XL"]
COLORS = ["Black", "White", "Navy", "Maroon"]

PRODUCTS = [
    # (name, category slug, price, description, sizes, colors)
    ("Linen Wrap Dress", "women", 2499, "Breathable linen wrap dress with a tie waist and midi length.", SIZES_APPAREL, ["Black", "White", "Maroon"]),
    ("Floral Midi Skirt", "women", 1299, "Flowy midi skirt with an elastic waistband and soft crepe fabric.", SIZES_APPAREL, ["Navy", "Maroon"]),
    ("Slim Fit Oxford Shirt", "men", 1799, "Classic cotton oxford shirt with a button-down collar.", SIZES_APPAREL, ["White", "Navy", "Black"]),
    ("Relaxed Chino Trousers", "men", 1999, "Comfort-fit stretch chinos for everyday wear.", ["28", "30", "32", "34"], ["Navy", "Black"]),
    ("Leather Chelsea Boots", "footwear", 4999, "Genuine leather chelsea boots with a cushioned insole.", ["7", "8", "9", "10"], ["Black", "Maroon"]),
    ("Canvas Low-Top Sneakers", "footwear", 1499, "Lightweight canvas sneakers with a vulcanised rubber sole.", ["7", "8", "9", "10"], ["White", "Navy"]),
    ("Leather Belt", "accessories", 899, "Full-grain leather belt with a brushed metal buckle.", ["S", "M", "L"], ["Black", "Maroon"]),
    ("Structured Tote Bag", "accessories", 2299, "Everyday structured tote with a zip pocket and detachable strap.", ["One Size"], ["Black", "Navy"]),
]


async def main() -> None:
    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    Session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with Session() as db:
        categories: dict[str, Category] = {}
        for name, slug in CATEGORIES:
            cat = (await db.execute(select(Category).where(Category.slug == slug))).scalar_one_or_none()
            if cat is None:
                cat = Category(id=uuid.uuid4(), name=name, slug=slug)
                db.add(cat)
            categories[slug] = cat
        await db.flush()

        created = 0
        for name, cat_slug, price, description, sizes, colors in PRODUCTS:
            exists = (await db.execute(select(Product).where(Product.name == name))).scalar_one_or_none()
            if exists:
                continue
            product = Product(
                id=uuid.uuid4(),
                name=name,
                description=description,
                category_id=categories[cat_slug].id,
                price=price,
                image_urls=[],
                is_active=True,
            )
            for size in sizes:
                for color in colors:
                    product.variants.append(
                        ProductVariant(
                            id=uuid.uuid4(),
                            size=size,
                            color=color,
                            sku=f"{cat_slug[:3].upper()}-{name[:4].upper().replace(' ', '')}-{size}-{color[:3].upper()}-{uuid.uuid4().hex[:6]}",
                            stock_qty=5,
                        )
                    )
            db.add(product)
            created += 1

        await db.commit()
        print(f"✓ Categories ready: {len(categories)}")
        print(f"✓ Products created: {created}")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
