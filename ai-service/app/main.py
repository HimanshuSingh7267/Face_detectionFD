"""FastAPI application entry point with lifespan resource management and error handling."""
import asyncio
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.api.detection_routes import router as detection_router
from app.api.health import router as legacy_health_router
from app.api.health_routes import router as health_router
from app.api.liveness_routes import router as liveness_router
from app.api.recognition_routes import router as recognition_router
from app.core.config import settings, validate_env
from app.detection.face_detector import FaceDetectorEngine
from app.detection.image_processor import ImageProcessor
from app.recognition.face_embedder import ArcFaceEmbedder
from app.schemas.detection_schema import ErrorResponse

logger = logging.getLogger("facevision.ai")

validate_env()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize MediaPipe FaceDetector on a dedicated worker thread and release on shutdown."""
    executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="mediapipe-worker")
    loop = asyncio.get_running_loop()

    app.state.detection_executor = executor
    app.state.detector = None
    app.state.image_processor = None
    app.state.detector_ready = False
    app.state.embedder = None
    app.state.recognition_ready = False

    try:
        detector = await loop.run_in_executor(
            executor, lambda: FaceDetectorEngine(config=settings.detection)
        )
        processor = ImageProcessor(detector=detector, config=settings.detection)
        app.state.detector = detector
        app.state.image_processor = processor
        app.state.detector_ready = True
        logger.info("FaceDetectorEngine initialized successfully.")
    except Exception as exc:
        logger.exception("Failed to initialize FaceDetectorEngine: %s", exc)
        app.state.detector_ready = False

    try:
        embedder = ArcFaceEmbedder(config=settings.recognition)
        app.state.embedder = embedder
        app.state.recognition_ready = True
        logger.info("ArcFaceEmbedder initialized successfully.")
    except Exception as exc:
        logger.exception("Failed to initialize ArcFaceEmbedder: %s", exc)
        app.state.recognition_ready = False

    try:
        yield
    finally:
        app.state.detector_ready = False
        app.state.recognition_ready = False
        if getattr(app.state, "embedder", None) is not None:
            app.state.embedder.close()
            app.state.embedder = None
        if getattr(app.state, "image_processor", None) is not None:
            app.state.image_processor.close()
            app.state.image_processor = None
        if getattr(app.state, "detector", None) is not None:
            await loop.run_in_executor(executor, app.state.detector.close)
            app.state.detector = None
        executor.shutdown(wait=True)
        app.state.detection_executor = None
        logger.info("FaceDetectorEngine resources released.")


app = FastAPI(
    title=settings.app_name,
    version=settings.api_version,
    description=(
        "Independent Python FastAPI AI Service for FaceVision. "
        "Exposes MediaPipe + OpenCV face detection for uploaded images, annotated images, "
        "and client-captured webcam frames (JPG, JPEG, PNG, WEBP)."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    """Return standardized JSON error responses for HTTP exceptions."""
    payload = ErrorResponse(
        success=False,
        error="Request failed",
        detail=str(exc.detail),
    )
    return JSONResponse(status_code=exc.status_code, content=payload.model_dump())


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Return standardized 422 error responses for request validation failures."""
    detail = (
        str(exc.errors())
        if settings.app_env == "development"
        else "Invalid request payload or missing required file."
    )
    payload = ErrorResponse(
        success=False,
        error="Validation error",
        detail=detail,
    )
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content=payload.model_dump(),
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(
    _request: Request, exc: Exception
) -> JSONResponse:
    """Catch-all handler that hides internal stack traces in production."""
    logger.exception("Unhandled error: %s", exc)
    detail = str(exc) if settings.app_env == "development" else "Internal server error."
    payload = ErrorResponse(
        success=False,
        error="Internal server error",
        detail=detail,
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=payload.model_dump(),
    )


@app.get("/", tags=["Health"], summary="Root service status")
def root() -> dict:
    """Root status endpoint."""
    return {
        "success": True,
        "service": settings.app_name,
        "version": settings.api_version,
        "environment": settings.app_env,
        "message": "FaceVision AI Service is running.",
    }


app.include_router(health_router)
app.include_router(legacy_health_router, prefix="/api")
app.include_router(detection_router, prefix=settings.api_prefix)
app.include_router(recognition_router, prefix=settings.api_prefix)
app.include_router(liveness_router, prefix=settings.api_prefix)
