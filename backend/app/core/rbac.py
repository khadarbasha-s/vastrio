from enum import Enum
from typing import Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError

from app.core.security import decode_access_token

bearer_scheme = HTTPBearer(auto_error=True)


class Role(str, Enum):
    CUSTOMER = "ROLE_CUSTOMER"
    SELLER = "ROLE_SELLER"
    DELIVERY = "ROLE_DELIVERY"
    ADMIN = "ROLE_ADMIN"


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> dict:
    """
    Validates the Bearer JWT and returns the decoded user payload.
    Raises 401 for missing/invalid/expired tokens.
    """
    try:
        payload = decode_access_token(credentials.credentials)
        return {"user_id": payload["sub"], "role": payload["role"]}
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
            headers={"WWW-Authenticate": "Bearer"},
        )


def require_role(*roles: Role) -> Callable:
    """
    Returns a FastAPI dependency that enforces role-based access.
    The backend validates role on every request — not just the mobile nav.
    """
    allowed = {r.value for r in roles}

    def dependency(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user["role"] not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action.",
            )
        return current_user

    return dependency


# Convenience dependencies — import and use directly in routers
require_customer = require_role(Role.CUSTOMER)
require_seller = require_role(Role.SELLER)
require_delivery = require_role(Role.DELIVERY)
require_admin = require_role(Role.ADMIN)
require_any_user = require_role(Role.CUSTOMER, Role.SELLER, Role.DELIVERY, Role.ADMIN)
