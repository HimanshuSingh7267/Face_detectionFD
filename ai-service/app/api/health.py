from fastapi import APIRouter
from app.core.config import settings

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check() -> dict:
    """Service health check endpoint."""
    return {
        "success": True,
        "status": "healthy",
        "service": settings.app_name,
        "environment": settings.app_env,
    }
