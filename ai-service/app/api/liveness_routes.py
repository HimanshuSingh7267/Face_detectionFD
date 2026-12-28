"""FastAPI endpoints for multi-frame liveness detection."""
import asyncio
from concurrent.futures import ThreadPoolExecutor
import time
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from app.api.detection_routes import COMMON_ERROR_RESPONSES, _read_and_validate_upload
from app.core.config import Settings
from app.detection.image_processor import ImageProcessor, InvalidImageError
from app.dependencies import get_detection_executor, get_image_processor, get_settings
from app.liveness.liveness_service import LivenessService
from app.schemas.liveness_schema import (
    LivenessAnalyzeResponse,
    LivenessHealthResponse,
    LivenessResult,
)

router = APIRouter(prefix="/liveness", tags=["Liveness Detection"])
_liveness_service = LivenessService()


@router.get(
    "/health",
    response_model=LivenessHealthResponse,
    summary="Liveness engine health check",
)
def liveness_health(request: Request) -> LivenessHealthResponse:
    """Return availability of the liveness engine."""
    ready = bool(getattr(request.app.state, "detector_ready", False))
    return LivenessHealthResponse(
        success=True,
        status="healthy" if ready else "degraded",
        ready=ready,
        detectorInitialized=ready,
    )


@router.post(
    "/analyze",
    response_model=LivenessAnalyzeResponse,
    responses=COMMON_ERROR_RESPONSES,
    summary="Analyze a short sequence of frames for liveness",
    description=(
        "Accepts 2 to 5 sequential frames and a challengeType (`center_steady`, `turn_left`, "
        "`turn_right`). Evaluates face presence, sharpness, temporal variation, and challenge response."
    ),
)
async def analyze_liveness(
    frames: list[UploadFile] = File(..., description="2 to 5 sequential image frames"),
    challengeType: str = Form(default="center_steady"),
    settings: Settings = Depends(get_settings),
    processor: ImageProcessor = Depends(get_image_processor),
    executor: ThreadPoolExecutor = Depends(get_detection_executor),
) -> LivenessAnalyzeResponse:
    """Analyze sequential frames for liveness and challenge completion."""
    if not frames or len(frames) > 5:
        for f in frames or []:
            await f.close()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide between 1 and 5 frames for liveness analysis.",
        )

    start = time.perf_counter()
    frame_payloads: list[tuple[bytes, str | None]] = []
    for f in frames:
        raw = await _read_and_validate_upload(f, settings)
        frame_payloads.append((raw, f.filename))

    loop = asyncio.get_running_loop()
    try:
        result = await loop.run_in_executor(
            executor,
            lambda: _liveness_service.analyze_bytes(
                frame_payloads, challengeType, processor
            ),
        )
    except InvalidImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc

    elapsed_ms = max(0, int(round((time.perf_counter() - start) * 1000)))
    return LivenessAnalyzeResponse(
        success=True,
        liveness=LivenessResult(**result),
        processingTime=elapsed_ms,
    )
