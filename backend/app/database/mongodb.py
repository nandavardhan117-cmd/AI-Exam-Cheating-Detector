"""
MongoDB database connection using Motor async driver.
"""

from motor.motor_asyncio import AsyncIOMotorClient
from pydantic_settings import BaseSettings
from typing import Optional
import logging

logger = logging.getLogger(__name__)


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    MONGODB_URL: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "proctorAI"
    SECRET_KEY: str = "super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    FRONTEND_URL: str = "http://localhost:5173"
    ENVIRONMENT: str = "development"
    YOLO_MODEL_PATH: str = "models/yolov8n.pt"
    CHEATING_SCORE_THRESHOLD: int = 85
    ADMIN_EMAIL: str = "admin@proctorai.com"
    ADMIN_PASSWORD: str = "Admin@123456"

    model_config = {"env_file": ".env", "extra": "ignore"}



settings = Settings()


class Database:
    """MongoDB database client wrapper."""

    client: Optional[AsyncIOMotorClient] = None
    db = None


db_instance = Database()


async def connect_to_mongo():
    """Create MongoDB connection on application startup."""
    logger.info(f"Connecting to MongoDB: {settings.DATABASE_NAME}")
    db_instance.client = AsyncIOMotorClient(settings.MONGODB_URL)
    db_instance.db = db_instance.client[settings.DATABASE_NAME]

    # Create indexes
    await create_indexes()
    logger.info("✅ Connected to MongoDB successfully")


async def close_mongo_connection():
    """Close MongoDB connection on application shutdown."""
    if db_instance.client:
        db_instance.client.close()
        logger.info("MongoDB connection closed")


async def create_indexes():
    """Create database indexes for performance."""
    db = db_instance.db

    # Users collection
    await db.users.create_index("email", unique=True)
    await db.users.create_index("role")

    # Exams collection
    await db.exams.create_index("student_id")
    await db.exams.create_index("status")
    await db.exams.create_index("created_at")

    # Violations collection
    await db.violations.create_index("exam_id")
    await db.violations.create_index("timestamp")
    await db.violations.create_index([("exam_id", 1), ("timestamp", -1)])

    # Reports collection
    await db.reports.create_index("exam_id", unique=True)
    await db.reports.create_index("student_id")

    # Sessions collection
    await db.sessions.create_index("user_id")
    await db.sessions.create_index("exam_id")

    logger.info("Database indexes created")


def get_database():
    """Return the database instance."""
    return db_instance.db
