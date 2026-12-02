from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # App
    APP_NAME: str = "Fashion Marketplace API"
    DEBUG: bool = False
    PUBLIC_BASE_URL: str = "http://localhost:8000"

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:password@localhost:5432/fashion_marketplace"

    # Redis
    REDIS_URL: str = "redis://:redispassword@localhost:6379"

    # JWT
    SECRET_KEY: str = "change-this-secret"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    ALGORITHM: str = "HS256"

    # OTP
    OTP_EXPIRE_MINUTES: int = 5
    OTP_MAX_ATTEMPTS: int = 3

    # Auth mode: "captcha" (dev) or "otp" (production)
    AUTH_MODE: str = "captcha"

    # Google reCAPTCHA v2
    # Dev test secret (always passes): 6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe
    # Replace with real secret from console.google.com/recaptcha before production
    RECAPTCHA_SECRET_KEY: str = "6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe"

    # Twilio SMS (used only when AUTH_MODE=otp)
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_FROM_NUMBER: str = ""

    # AWS S3
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_REGION: str = "ap-south-1"
    S3_BUCKET_NAME: str = "fashion-marketplace-media"

    # Razorpay
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""

    # Firebase
    FIREBASE_CREDENTIALS_PATH: str = "./firebase-credentials.json"

    model_config = {"env_file": ".env", "case_sensitive": True}


settings = Settings()
