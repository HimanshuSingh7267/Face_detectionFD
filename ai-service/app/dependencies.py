"""Shared FastAPI dependencies for settings, detection processor, embedder, and executor."""
from concurrent.futures import ThreadPoolExecutor
from fastapi import HTTPException, Request, status
from app.core.config import Settings, settings
from app.detection.image_processor import ImageProcessor
from app.recognition.face_embedder import ArcFaceEmbedder


def get_settings() -> Settings:
    """Provide application settings."""
    return settings


def get_image_processor(request: Request) -> ImageProcessor:
    """Provide the shared ImageProcessor initialized during app startup."""
    ready = getattr(request.app.state, "detector_ready", False)
    processor = getattr(request.app.state, "image_processor", None)
    if not ready or processor is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI face detection service is not initialized or unavailable.",
        )
    return processor


def get_face_embedder(request: Request) -> ArcFaceEmbedder:
    """Provide the shared ArcFaceEmbedder initialized during app startup."""
    ready = getattr(request.app.state, "recognition_ready", False)
    embedder = getattr(request.app.state, "embedder", None)
    if not ready or embedder is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI face recognition engine is not initialized or unavailable.",
        )
    return embedder


def get_detection_executor(request: Request) -> ThreadPoolExecutor:
    """Provide the dedicated single-thread executor for MediaPipe inference."""
    executor = getattr(request.app.state, "detection_executor", None)
    if executor is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI detection worker is unavailable.",
        )
    return executor
