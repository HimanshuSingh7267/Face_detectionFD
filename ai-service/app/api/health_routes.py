"""Health and readiness check endpoints for FaceVision AI Service."""
from fastapi import APIRouter, HTTPException, Request, status
from app.core.config import settings
from app.schemas.detection_schema import ErrorResponse, HealthCheckResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthCheckResponse,
    summary="Service health check",
    description="Verify that the FastAPI application is operational and report detector & recognition readiness.",
)
def health_check(request: Request) -> HealthCheckResponse:
    """Return service health and engine initialization status."""
    det_ready = bool(getattr(request.app.state, "detector_ready", False))
    rec_ready = bool(getattr(request.app.state, "recognition_ready", False))
    return HealthCheckResponse(
        success=True,
        service=settings.app_name,
        status="healthy" if det_ready else "degraded",
        version=settings.api_version,
        ready=det_ready,
        detectorInitialized=det_ready,
        recognitionInitialized=rec_ready,
    )


@router.get(
    "/health/ready",
    response_model=HealthCheckResponse,
    responses={503: {"model": ErrorResponse, "description": "AI detector not ready"}},
    summary="Service readiness probe",
    description="Returns HTTP 200 when the MediaPipe face detector is initialized, or HTTP 503 otherwise.",
)
def readiness_check(request: Request) -> HealthCheckResponse:
    """Verify whether the face detection engine has initialized successfully."""
    det_ready = bool(getattr(request.app.state, "detector_ready", False))
    rec_ready = bool(getattr(request.app.state, "recognition_ready", False))
    if not det_ready:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Face detection engine is not ready.",
        )
    return HealthCheckResponse(
        success=True,
        service=settings.app_name,
        status="healthy",
        version=settings.api_version,
        ready=True,
        detectorInitialized=True,
        recognitionInitialized=rec_ready,
    )
