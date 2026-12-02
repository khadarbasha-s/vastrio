from pathlib import Path

MEDIA_ROOT = Path(__file__).resolve().parents[2] / "media"
PRODUCT_MEDIA_DIR = MEDIA_ROOT / "products"
PRODUCT_MEDIA_DIR.mkdir(parents=True, exist_ok=True)
