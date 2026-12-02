"""
Creates the admin user with a password.
Run once after migrations:
    source venv/bin/activate
    python create_admin.py
"""
import asyncio
import getpass
import os
import uuid
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select

from app.core.config import settings
from app.authentication.models import User

_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

ADMIN_MOBILE   = "+917093365129"
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD") or getpass.getpass("Admin password: ")
ADMIN_ROLE     = "ROLE_ADMIN"


async def main():
    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    Session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with Session() as session:
        result = await session.execute(select(User).where(User.mobile == ADMIN_MOBILE))
        user = result.scalar_one_or_none()

        if user:
            user.role = ADMIN_ROLE
            user.password_hash = _pwd_ctx.hash(ADMIN_PASSWORD)
            user.is_active = True
            user.is_verified = True
            await session.commit()
            print("✓ Admin user updated")
        else:
            user = User(
                id=uuid.uuid4(),
                mobile=ADMIN_MOBILE,
                password_hash=_pwd_ctx.hash(ADMIN_PASSWORD),
                role=ADMIN_ROLE,
                is_active=True,
                is_verified=True,
            )
            session.add(user)
            await session.commit()
            print("✓ Admin user created")

    await engine.dispose()
    print("\n── Admin Credentials ──────────────")
    print(f"  Mobile   : {ADMIN_MOBILE}")
    print("  Password : (the one you entered)")
    print(f"  Role     : {ADMIN_ROLE}")
    print(f"  Login at : http://localhost:3000/login")
    print("────────────────────────────────────")


if __name__ == "__main__":
    asyncio.run(main())
