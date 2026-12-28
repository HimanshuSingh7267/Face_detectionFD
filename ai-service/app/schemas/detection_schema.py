"""Structured Pydantic schemas for detection engine and FastAPI responses."""
from typing import Optional
from pydantic import BaseModel, Field


class DetectedFace(BaseModel):
    """Pixel-based bounding box and confidence score for a single detected face."""

    x: int = Field(..., ge=0, description="Top-left X coordinate in pixels")
    y: int = Field(..., ge=0, description="Top-left Y coordinate in pixels")
    width: int = Field(..., gt=0, description="Bounding box width in pixels")
    height: int = Field(..., gt=0, description="Bounding box height in pixels")
    confidence: float = Field(
        ..., ge=0.0, le=1.0, description="Detection confidence score (0.0 - 1.0)"
    )


class DetectionResponse(BaseModel):
    """Internal detection engine response payload."""

    success: bool = Field(default=True, description="Whether detection succeeded")
    faceCount: int = Field(..., ge=0, description="Total number of detected faces")
    imageWidth: int = Field(..., gt=0, description="Original image width in pixels")
    imageHeight: int = Field(..., gt=0, description="Original image height in pixels")
    faces: list[DetectedFace] = Field(
        default_factory=list, description="List of detected face bounding boxes"
    )
    processingTime: int = Field(
        ..., ge=0, description="Total processing time in milliseconds"
    )


class ApiFaceItem(DetectedFace):
    """Indexed face detection result returned by FastAPI endpoints."""

    faceId: int = Field(..., ge=1, description="1-based face index within the image")


class DetectionData(BaseModel):
    """Normalized detection payload wrapped inside FastAPI responses."""

    faceCount: int = Field(..., ge=0, description="Total number of detected faces")
    imageWidth: int = Field(..., gt=0, description="Original image width in pixels")
    imageHeight: int = Field(..., gt=0, description="Original image height in pixels")
    faces: list[ApiFaceItem] = Field(
        default_factory=list, description="Detected faces with bounding boxes"
    )
    processingTime: int = Field(
        ..., ge=0, description="Total processing time in milliseconds"
    )


class ImageDetectionApiResponse(BaseModel):
    """Response schema for POST /api/v1/detect/image."""

    success: bool = Field(default=True)
    message: str = Field(default="Face detection completed successfully")
    data: DetectionData


class FrameDetectionApiResponse(BaseModel):
    """Response schema for POST /api/v1/detect/frame."""

    success: bool = Field(default=True)
    message: str = Field(default="Frame detection completed successfully")
    data: DetectionData


class HealthCheckResponse(BaseModel):
    """Response schema for GET /health and GET /health/ready."""

    success: bool = Field(default=True)
    service: str
    status: str
    version: str
    ready: bool
    detectorInitialized: bool
    recognitionInitialized: bool = False


class ErrorResponse(BaseModel):
    """Standardized error response schema."""

    success: bool = Field(default=False)
    error: str
    detail: Optional[str] = None
