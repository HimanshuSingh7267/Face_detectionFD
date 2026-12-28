"""Pydantic schemas for liveness detection endpoints."""
from pydantic import BaseModel, Field


class LivenessResult(BaseModel):
    """Structured liveness evaluation outcome."""

    status: str = Field(..., description="passed | failed | inconclusive")
    confidence: float = Field(..., ge=0.0, le=1.0)
    challengeCompleted: bool
    reason: str
    framesAnalyzed: int = Field(..., ge=0)


class LivenessAnalyzeResponse(BaseModel):
    """Response schema for POST /api/v1/liveness/analyze."""

    success: bool = True
    liveness: LivenessResult
    processingTime: int = Field(..., ge=0)


class LivenessHealthResponse(BaseModel):
    """Response schema for GET /api/v1/liveness/health."""

    success: bool = True
    status: str
    ready: bool
    detectorInitialized: bool
