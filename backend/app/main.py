"""
ProctorAI — FastAPI Main Application
Entry point for the backend server.
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import logging

from app.database.mongodb import connect_to_mongo, close_mongo_connection
from app.api import auth, exam, detect, reports, students, analytics
from app.websocket.monitor import router as ws_router
from app.utils.logger import setup_logger
from app.middleware.rate_limit import setup_rate_limiter
from app.services.auth_service import seed_admin_user

# Setup logging
logger = setup_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: startup and shutdown events."""
    # Startup
    logger.info("🚀 ProctorAI Backend starting up...")
    await connect_to_mongo()
    await seed_admin_user()
    logger.info("✅ ProctorAI Backend ready!")
    yield
    # Shutdown
    logger.info("🛑 ProctorAI Backend shutting down...")
    await close_mongo_connection()


def create_application() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title="ProctorAI API",
        description="AI-powered exam proctoring system backend",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # ── CORS Middleware ────────────────────────────────────────────────────────
    from app.database.mongodb import settings
    origins = [
        settings.FRONTEND_URL,
        "http://localhost:5173",
        "http://localhost:3000",
    ]

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_origin_regex=r"https://.*\.vercel\.app",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── Rate Limiting ──────────────────────────────────────────────────────────
    setup_rate_limiter(app)

    # ── Routers ───────────────────────────────────────────────────────────────
    app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
    app.include_router(exam.router, prefix="/exam", tags=["Exam"])
    app.include_router(detect.router, prefix="/detect", tags=["AI Detection"])
    app.include_router(reports.router, prefix="/reports", tags=["Reports"])
    app.include_router(students.router, prefix="/students", tags=["Students"])
    app.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
    app.include_router(ws_router, tags=["WebSocket"])

    # ── Global Exception Handler ───────────────────────────────────────────────
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        logger.error(f"Unhandled exception: {exc}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error", "error": str(exc)},
        )

    # ── Health Check ──────────────────────────────────────────────────────────
    @app.get("/", tags=["Health"])
    async def root():
        return {
            "status": "healthy",
            "app": "ProctorAI",
            "version": "1.0.0",
            "docs": "/docs",
        }

    @app.get("/health", tags=["Health"])
    async def health_check():
        return {"status": "ok", "service": "ProctorAI Backend"}

    return app


app = create_application()
