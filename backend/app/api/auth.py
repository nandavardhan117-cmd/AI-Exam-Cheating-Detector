"""Authentication API endpoints."""

from fastapi import APIRouter, HTTPException, status, Request
from app.schemas.schemas import RegisterRequest, LoginRequest, TokenResponse
from app.services.auth_service import register_user, login_user
from app.middleware.rate_limit import limiter

router = APIRouter()


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def register(request: Request, body: RegisterRequest):
    """Register a new user (student or admin)."""
    try:
        result = await register_user(
            name=body.name,
            email=body.email,
            password=body.password,
            role=body.role.value,
        )
        user = result["user"]
        user.pop("password_hash", None)
        return TokenResponse(
            access_token=result["token"],
            token_type="bearer",
            user=user,
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/login", response_model=TokenResponse)
@limiter.limit("20/minute")
async def login(request: Request, body: LoginRequest):
    """Login with email and password. Returns JWT token."""
    try:
        result = await login_user(email=body.email, password=body.password)
        user = result["user"]
        user.pop("password_hash", None)
        return TokenResponse(
            access_token=result["token"],
            token_type="bearer",
            user=user,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
            headers={"WWW-Authenticate": "Bearer"},
        )


@router.post("/forgot-password")
@limiter.limit("5/minute")
async def forgot_password(request: Request, body: dict):
    """Initiate password reset flow (email not implemented — placeholder)."""
    # In production: send reset email
    return {"message": "If this email exists, a reset link has been sent."}
