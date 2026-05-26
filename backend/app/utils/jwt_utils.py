"""JWT utility functions for token creation and verification."""

from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import JWTError, jwt
from app.database.mongodb import settings
import logging

logger = logging.getLogger(__name__)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create a JWT access token."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire, "iat": datetime.now(timezone.utc)})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def verify_token(token: str) -> Optional[dict]:
    """Verify and decode a JWT token. Returns payload or None."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except JWTError as e:
        logger.warning(f"JWT verification failed: {e}")
        return None


def get_token_data(token: str) -> Optional[dict]:
    """Extract user data from token payload."""
    payload = verify_token(token)
    if not payload:
        return None
    user_id = payload.get("sub")
    role = payload.get("role")
    if not user_id:
        return None
    return {"user_id": user_id, "role": role}
