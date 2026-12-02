import httpx
from fastapi import HTTPException, status

from app.core.config import settings

GOOGLE_VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify"


async def verify_recaptcha(token: str, remote_ip: str | None = None) -> None:
    """
    Verifies a reCAPTCHA v2 token with Google's API.
    Raises HTTP 400 if the token is invalid or the score is too low.

    Dev test keys always return success=true so no Google account is needed
    during development. Swap RECAPTCHA_SECRET_KEY in .env for production keys.
    """
    if not token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CAPTCHA verification is required.",
        )

    payload: dict = {
        "secret": settings.RECAPTCHA_SECRET_KEY,
        "response": token,
    }
    if remote_ip:
        payload["remoteip"] = remote_ip

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(GOOGLE_VERIFY_URL, data=payload)
            result = response.json()
    except httpx.RequestError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not reach CAPTCHA verification service. Please try again.",
        )

    if not result.get("success"):
        error_codes = result.get("error-codes", [])
        # timeout-or-duplicate: token already used or expired
        if "timeout-or-duplicate" in error_codes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CAPTCHA expired. Please complete the verification again.",
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CAPTCHA verification failed. Please try again.",
        )
