"""Authentication service — register, login, seed admin."""

from passlib.context import CryptContext
from app.database.mongodb import get_database, settings
from app.models.models import user_document, serialize_doc
from app.utils.jwt_utils import create_access_token
from app.utils.logger import setup_logger
from typing import Optional

logger = setup_logger(__name__)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


async def register_user(name: str, email: str, password: str, role: str = "student") -> dict:
    """Register a new user. Raises ValueError if email already exists."""
    db = get_database()

    existing = await db.users.find_one({"email": email})
    if existing:
        raise ValueError("Email already registered")

    doc = user_document(name, email, hash_password(password), role)
    result = await db.users.insert_one(doc)
    doc["_id"] = result.inserted_id

    user = serialize_doc(doc)
    token = create_access_token({"sub": user["id"], "role": user["role"]})
    return {"user": user, "token": token}


async def login_user(email: str, password: str) -> dict:
    """Authenticate user and return JWT token. Raises ValueError on failure."""
    db = get_database()

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(password, user["password_hash"]):
        raise ValueError("Invalid email or password")

    if not user.get("is_active", True):
        raise ValueError("Account is deactivated")

    serialized = serialize_doc(user)
    token = create_access_token({"sub": serialized["id"], "role": serialized["role"]})

    # Remove sensitive fields
    serialized.pop("password_hash", None)
    return {"user": serialized, "token": token}


async def seed_admin_user():
    """Create the default admin user if it doesn't exist."""
    db = get_database()
    existing = await db.users.find_one({"email": settings.ADMIN_EMAIL})
    if not existing:
        doc = user_document(
            name="Admin",
            email=settings.ADMIN_EMAIL,
            password_hash=hash_password(settings.ADMIN_PASSWORD),
            role="admin",
        )
        await db.users.insert_one(doc)
        logger.info(f"✅ Admin user seeded: {settings.ADMIN_EMAIL}")
    else:
        logger.info("Admin user already exists")


async def get_user_by_id(user_id: str) -> Optional[dict]:
    """Fetch user by ID."""
    from bson import ObjectId
    db = get_database()
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if user:
        serialized = serialize_doc(user)
        serialized.pop("password_hash", None)
        return serialized
    return None
