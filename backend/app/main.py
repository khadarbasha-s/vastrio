from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from jose import JWTError

from app.core.config import settings
from app.core.media import MEDIA_ROOT
from app.core.database import engine, Base
from app.core.redis import close_redis
from app.authentication.router import router as auth_router
from app.customers.router import router as customer_router
from app.products.router import router as product_router
from app.sellers.router import router as seller_router
from app.admin.router import router as admin_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create all tables (dev only — use Alembic in production)
    if settings.DEBUG:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    yield
    # Shutdown
    await engine.dispose()
    await close_redis()


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Fashion Marketplace REST API — Role-Based Access Control",
    # Disable docs in production
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    openapi_url="/openapi.json" if settings.DEBUG else None,
    lifespan=lifespan,
)

# ── CORS ─────────────────────────────────────────────────────────────────────
# In production, replace with explicit origin list
ALLOWED_ORIGINS = [
    "http://localhost:3000",   # admin panel (dev)
    "http://localhost:19006",  # Expo web (dev)
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

# ── Global exception handlers ─────────────────────────────────────────────────

@app.exception_handler(JWTError)
async def jwt_error_handler(request: Request, exc: JWTError):
    return JSONResponse(
        status_code=status.HTTP_401_UNAUTHORIZED,
        content={"success": False, "error": {"code": "INVALID_TOKEN", "message": str(exc)}},
    )

@app.exception_handler(Exception)
async def generic_error_handler(request: Request, exc: Exception):
    if settings.DEBUG:
        raise exc
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"success": False, "error": {"code": "SERVER_ERROR", "message": "An unexpected error occurred."}},
    )

# ── Routers ───────────────────────────────────────────────────────────────────
API_PREFIX = "/v1"

app.mount("/media", StaticFiles(directory=MEDIA_ROOT), name="media")
app.include_router(auth_router, prefix=API_PREFIX)
app.include_router(customer_router, prefix=API_PREFIX)
app.include_router(product_router, prefix=API_PREFIX)
app.include_router(seller_router, prefix=API_PREFIX)
app.include_router(admin_router, prefix=API_PREFIX)
# Phase 4+: app.include_router(order_router, prefix=API_PREFIX)
# Phase 5+: app.include_router(delivery_router, prefix=API_PREFIX)

# ── Health check ──────────────────────────────────────────────────────────────

@app.get("/health", tags=["Health"])
async def health():
    return {"status": "ok", "app": settings.APP_NAME, "version": "1.0.0"}
