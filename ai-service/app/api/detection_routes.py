"""Face detection REST API endpoints for images, annotated images, and webcam frames."""
import asyncio
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2
from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from app.core.config import Settings
from app.detection.image_processor import (
    ImageProcessingError,
    ImageProcessor,
    InvalidImageError,
)
from app.dependencies import get_detection_executor, get_image_processor, get_settings
from app.schemas.detection_schema import (
    ApiFaceItem,
    DetectionData,
    ErrorResponse,
    FrameDetectionApiResponse,
    ImageDetectionApiResponse,
)

router = APIRouter(tags=["Face Detection"])

COMMON_ERROR_RESPONSES = {
    400: {"model": ErrorResponse, "description": "Empty, corrupted, or invalid image"},
    413: {"model": ErrorResponse, "description": "Uploaded file exceeds size limit"},
    415: {"model": ErrorResponse, "description": "Unsupported image media type"},
    422: {"model": ErrorResponse, "description": "Request validation error"},
    500: {"model": ErrorResponse, "description": "Internal processing error"},
    503: {"model": ErrorResponse, "description": "AI detection service unavailable"},
}


async def _read_and_validate_upload(file: UploadFile, settings: Settings) -> bytes:
    """Validate uploaded file metadata/size and read bytes in memory."""
    allowed_exts = settings.detection.supported_image_formats
    if file.filename:
        ext = Path(file.filename).suffix.lower().lstrip(".")
        if ext and ext not in allowed_exts:
            await file.close()
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Unsupported file extension '.{ext}'. Supported: JPG, JPEG, PNG, WEBP.",
            )

    if file.content_type and file.content_type not in (
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "application/octet-stream",
    ):
        await file.close()
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported content type '{file.content_type}'. Supported: JPG, JPEG, PNG, WEBP.",
        )

    try:
        image_bytes = await file.read()
    finally:
        await file.close()

    if not image_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )

    max_bytes = settings.detection.max_image_size_bytes
    if len(image_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"Uploaded image exceeds maximum limit of {settings.detection.max_image_size_mb} MB.",
        )

    return image_bytes


async def _detect_in_worker(
    processor: ImageProcessor,
    executor: ThreadPoolExecutor,
    image_bytes: bytes,
    filename: str | None,
    annotate: bool = False,
):
    """Run MediaPipe detection on the dedicated worker thread without blocking asyncio."""
    loop = asyncio.get_running_loop()
    try:
        return await loop.run_in_executor(
            executor,
            lambda: processor.process_bytes(
                image_bytes, filename=filename, annotate=annotate
            ),
        )
    except InvalidImageError as exc:
        msg = str(exc)
        code = (
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE
            if "Unsupported" in msg
            else status.HTTP_400_BAD_REQUEST
        )
        raise HTTPException(status_code=code, detail=msg) from exc
    except ImageProcessingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process image for face detection.",
        ) from exc


def _to_detection_data(result) -> DetectionData:
    """Convert internal DetectionResponse to indexed DetectionData."""
    indexed_faces = [
        ApiFaceItem(
            faceId=idx + 1,
            x=face.x,
            y=face.y,
            width=face.width,
            height=face.height,
            confidence=face.confidence,
        )
        for idx, face in enumerate(result.faces)
    ]
    return DetectionData(
        faceCount=result.faceCount,
        imageWidth=result.imageWidth,
        imageHeight=result.imageHeight,
        faces=indexed_faces,
        processingTime=result.processingTime,
    )


@router.post(
    "/detect/image",
    response_model=ImageDetectionApiResponse,
    responses=COMMON_ERROR_RESPONSES,
    summary="Detect faces in an uploaded image",
    description=(
        "Upload a JPG, JPEG, PNG, or WEBP image (max 10 MB by default) via multipart/form-data. "
        "Detects one or multiple human faces and returns pixel bounding boxes, confidence scores, "
        "original image dimensions, and processing time in milliseconds."
    ),
)
async def detect_image(
    file: UploadFile = File(..., description="Image file (JPG, JPEG, PNG, or WEBP)"),
    settings: Settings = Depends(get_settings),
    processor: ImageProcessor = Depends(get_image_processor),
    executor: ThreadPoolExecutor = Depends(get_detection_executor),
) -> ImageDetectionApiResponse:
    """Detect all human faces in an uploaded image."""
    image_bytes = await _read_and_validate_upload(file, settings)
    result, _ = await _detect_in_worker(
        processor, executor, image_bytes, file.filename, annotate=False
    )
    return ImageDetectionApiResponse(
        success=True,
        message="Face detection completed successfully",
        data=_to_detection_data(result),
    )


@router.post(
    "/detect/image/annotated",
    responses={
        200: {
            "content": {"image/jpeg": {}},
            "description": "Annotated JPEG image with bounding boxes, confidence %, and face count",
        },
        **COMMON_ERROR_RESPONSES,
    },
    summary="Return an annotated image with detected face bounding boxes",
    description=(
        "Upload a JPG, JPEG, PNG, or WEBP image. Runs face detection, draws bounding boxes, "
        "confidence percentages, and total face count, and returns the annotated JPEG image."
    ),
)
async def detect_image_annotated(
    file: UploadFile = File(..., description="Image file (JPG, JPEG, PNG, or WEBP)"),
    settings: Settings = Depends(get_settings),
    processor: ImageProcessor = Depends(get_image_processor),
    executor: ThreadPoolExecutor = Depends(get_detection_executor),
) -> Response:
    """Detect faces and return an annotated JPEG image in memory."""
    image_bytes = await _read_and_validate_upload(file, settings)
    result, annotated = await _detect_in_worker(
        processor, executor, image_bytes, file.filename, annotate=True
    )

    ok, encoded = await run_in_threadpool(cv2.imencode, ".jpg", annotated)
    if not ok:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to encode annotated image.",
        )

    return Response(
        content=encoded.tobytes(),
        media_type="image/jpeg",
        headers={
            "Content-Disposition": 'inline; filename="annotated.jpg"',
            "X-Face-Count": str(result.faceCount),
            "X-Processing-Time-Ms": str(result.processingTime),
        },
    )


@router.post(
    "/detect/frame",
    response_model=FrameDetectionApiResponse,
    responses=COMMON_ERROR_RESPONSES,
    summary="Detect faces in a single webcam frame",
    description=(
        "Accepts an individual client-captured webcam frame (JPG, JPEG, PNG, or WEBP) "
        "and returns detected face coordinates, confidence scores, frame dimensions, and processing time."
    ),
)
async def detect_frame(
    file: UploadFile = File(..., description="Single webcam frame image"),
    settings: Settings = Depends(get_settings),
    processor: ImageProcessor = Depends(get_image_processor),
    executor: ThreadPoolExecutor = Depends(get_detection_executor),
) -> FrameDetectionApiResponse:
    """Detect faces in a single uploaded webcam frame."""
    image_bytes = await _read_and_validate_upload(file, settings)
    result, _ = await _detect_in_worker(
        processor, executor, image_bytes, file.filename, annotate=False
    )
    return FrameDetectionApiResponse(
        success=True,
        message="Frame detection completed successfully",
        data=_to_detection_data(result),
    )
