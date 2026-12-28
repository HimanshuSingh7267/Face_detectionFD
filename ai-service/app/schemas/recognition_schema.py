"""Pydantic schemas for ArcFace face recognition and similarity comparison."""
from typing import Optional
from pydantic import BaseModel, Field


class FaceEmbeddingItem(BaseModel):
    """Detected face bounding box paired with its 512-D ArcFace embedding."""

    faceId: int = Field(..., ge=1)
    x: int = Field(..., ge=0)
    y: int = Field(..., ge=0)
    width: int = Field(..., gt=0)
    height: int = Field(..., gt=0)
    confidence: float = Field(..., ge=0.0, le=1.0)
    embeddingDim: int = Field(..., gt=0)
    embedding: list[float]


class EmbeddingExtractionData(BaseModel):
    """Payload returned by POST /api/v1/recognition/embed."""

    faceCount: int = Field(..., ge=0)
    imageWidth: int = Field(..., gt=0)
    imageHeight: int = Field(..., gt=0)
    embeddingDim: int = Field(..., gt=0)
    faces: list[FaceEmbeddingItem] = Field(default_factory=list)
    processingTime: int = Field(..., ge=0)


class ExtractEmbeddingResponse(BaseModel):
    """Response schema for face embedding extraction."""

    success: bool = Field(default=True)
    message: str = Field(default="Face embeddings extracted successfully")
    data: EmbeddingExtractionData


class CompareEmbeddingsRequest(BaseModel):
    """Request body for comparing two 512-D face embeddings."""

    embedding1: list[float] = Field(..., min_length=1)
    embedding2: list[float] = Field(..., min_length=1)
    threshold: Optional[float] = Field(default=None, ge=0.0, le=1.0)


class ComparisonData(BaseModel):
    """Similarity comparison metrics and match decision."""

    isMatch: bool
    similarity: float = Field(..., ge=-1.0, le=1.0)
    distance: float = Field(..., ge=0.0)
    threshold: float = Field(..., ge=0.0, le=1.0)
    confidenceLabel: str


class CompareEmbeddingsResponse(BaseModel):
    """Response schema for POST /api/v1/recognition/compare-embeddings."""

    success: bool = Field(default=True)
    message: str = Field(default="Embeddings compared successfully")
    data: ComparisonData


class ComparedFaceSummary(BaseModel):
    """Bounding box and detection confidence of a compared face."""

    x: int = Field(..., ge=0)
    y: int = Field(..., ge=0)
    width: int = Field(..., gt=0)
    height: int = Field(..., gt=0)
    confidence: float = Field(..., ge=0.0, le=1.0)


class CompareImagesData(BaseModel):
    """Payload returned by POST /api/v1/recognition/compare-images."""

    comparison: ComparisonData
    face1: ComparedFaceSummary
    face2: ComparedFaceSummary
    processingTime: int = Field(..., ge=0)


class CompareImagesResponse(BaseModel):
    """Response schema for two-image face comparison."""

    success: bool = Field(default=True)
    message: str = Field(default="Face comparison completed successfully")
    data: CompareImagesData
