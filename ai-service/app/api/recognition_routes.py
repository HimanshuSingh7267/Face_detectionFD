"""FastAPI endpoints for ArcFace face embedding extraction and similarity matching."""
import asyncio
from concurrent.futures import ThreadPoolExecutor
import time
from typing import Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from app.api.detection_routes import COMMON_ERROR_RESPONSES, _read_and_validate_upload
from app.core.config import Settings
from app.detection.image_processor import ImageProcessor, InvalidImageError
from app.dependencies import (
    get_detection_executor,
    get_face_embedder,
    get_image_processor,
    get_settings,
)
from app.recognition.face_aligner import align_and_crop_face
from app.recognition.face_embedder import ArcFaceEmbedder
from app.recognition.face_matcher import compare_embeddings
from app.schemas.recognition_schema import (
    ComparedFaceSummary,
    CompareEmbeddingsRequest,
    CompareEmbeddingsResponse,
    CompareImagesData,
    CompareImagesResponse,
    ComparisonData,
    EmbeddingExtractionData,
    ExtractEmbeddingResponse,
    FaceEmbeddingItem,
)

router = APIRouter(prefix="/recognition", tags=["Face Recognition"])


def _extract_embeddings_sync(
    processor: ImageProcessor,
    embedder: ArcFaceEmbedder,
    image_bytes: bytes,
    filename: Optional[str],
):
    """Decode image, detect faces, align crops, and compute ArcFace embeddings."""
    processor.validate_format(image_bytes, filename=filename)
    bgr_image = processor.decode_image(image_bytes)
    det_res, _ = processor.process_array(bgr_image, annotate=False)

    items: list[FaceEmbeddingItem] = []
    for idx, face in enumerate(det_res.faces):
        aligned_rgb = align_and_crop_face(
            bgr_image, face, output_size=embedder.config.input_size
        )
        emb = embedder.extract_embedding(aligned_rgb)
        items.append(
            FaceEmbeddingItem(
                faceId=idx + 1,
                x=face.x,
                y=face.y,
                width=face.width,
                height=face.height,
                confidence=face.confidence,
                embeddingDim=int(emb.size),
                embedding=[round(float(v), 6) for v in emb.tolist()],
            )
        )

    return det_res.imageWidth, det_res.imageHeight, items


@router.post(
    "/embed",
    response_model=ExtractEmbeddingResponse,
    responses=COMMON_ERROR_RESPONSES,
    summary="Extract 512-D ArcFace embeddings for faces in an image",
    description=(
        "Upload a JPG, JPEG, PNG, or WEBP image. Detects all visible faces, aligns each face "
        "to 112x112 RGB, and returns L2-normalized 512-dimensional ArcFace embeddings."
    ),
)
async def extract_face_embeddings(
    file: UploadFile = File(..., description="Image file (JPG, JPEG, PNG, or WEBP)"),
    settings: Settings = Depends(get_settings),
    processor: ImageProcessor = Depends(get_image_processor),
    embedder: ArcFaceEmbedder = Depends(get_face_embedder),
    executor: ThreadPoolExecutor = Depends(get_detection_executor),
) -> ExtractEmbeddingResponse:
    """Detect faces and generate ArcFace embeddings for each face."""
    start = time.perf_counter()
    image_bytes = await _read_and_validate_upload(file, settings)
    loop = asyncio.get_running_loop()

    try:
        width, height, faces = await loop.run_in_executor(
            executor,
            lambda: _extract_embeddings_sync(
                processor, embedder, image_bytes, file.filename
            ),
        )
    except InvalidImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc

    elapsed_ms = max(0, int(round((time.perf_counter() - start) * 1000)))
    return ExtractEmbeddingResponse(
        success=True,
        message="Face embeddings extracted successfully",
        data=EmbeddingExtractionData(
            faceCount=len(faces),
            imageWidth=width,
            imageHeight=height,
            embeddingDim=settings.recognition.embedding_dim,
            faces=faces,
            processingTime=elapsed_ms,
        ),
    )


@router.post(
    "/compare-images",
    response_model=CompareImagesResponse,
    responses=COMMON_ERROR_RESPONSES,
    summary="Compare faces between two uploaded images",
    description=(
        "Upload two face images (`image1` and `image2`). Extracts the primary face embedding "
        "from each image and computes cosine similarity, Euclidean distance, and match verdict."
    ),
)
async def compare_two_images(
    image1: UploadFile = File(..., description="First face image"),
    image2: UploadFile = File(..., description="Second face image"),
    threshold: Optional[float] = Query(default=None, ge=0.0, le=1.0),
    settings: Settings = Depends(get_settings),
    processor: ImageProcessor = Depends(get_image_processor),
    embedder: ArcFaceEmbedder = Depends(get_face_embedder),
    executor: ThreadPoolExecutor = Depends(get_detection_executor),
) -> CompareImagesResponse:
    """Compare the primary detected face in two uploaded images."""
    start = time.perf_counter()
    bytes1 = await _read_and_validate_upload(image1, settings)
    bytes2 = await _read_and_validate_upload(image2, settings)
    loop = asyncio.get_running_loop()

    try:
        _, _, faces1 = await loop.run_in_executor(
            executor,
            lambda: _extract_embeddings_sync(processor, embedder, bytes1, image1.filename),
        )
        _, _, faces2 = await loop.run_in_executor(
            executor,
            lambda: _extract_embeddings_sync(processor, embedder, bytes2, image2.filename),
        )
    except InvalidImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc

    if not faces1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No face detected in image1.",
        )
    if not faces2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No face detected in image2.",
        )

    primary1 = max(faces1, key=lambda f: f.width * f.height)
    primary2 = max(faces2, key=lambda f: f.width * f.height)
    match_res = compare_embeddings(
        primary1.embedding, primary2.embedding, threshold=threshold
    )

    elapsed_ms = max(0, int(round((time.perf_counter() - start) * 1000)))
    return CompareImagesResponse(
        success=True,
        message="Face comparison completed successfully",
        data=CompareImagesData(
            comparison=ComparisonData(**match_res),
            face1=ComparedFaceSummary(
                x=primary1.x,
                y=primary1.y,
                width=primary1.width,
                height=primary1.height,
                confidence=primary1.confidence,
            ),
            face2=ComparedFaceSummary(
                x=primary2.x,
                y=primary2.y,
                width=primary2.width,
                height=primary2.height,
                confidence=primary2.confidence,
            ),
            processingTime=elapsed_ms,
        ),
    )


@router.post(
    "/compare-embeddings",
    response_model=CompareEmbeddingsResponse,
    responses=COMMON_ERROR_RESPONSES,
    summary="Compare two pre-computed face embedding vectors",
    description="Computes cosine similarity, Euclidean distance, and match verdict between two embeddings.",
)
async def compare_two_embeddings(
    payload: CompareEmbeddingsRequest,
) -> CompareEmbeddingsResponse:
    """Compare two face embedding vectors."""
    try:
        match_res = compare_embeddings(
            payload.embedding1, payload.embedding2, threshold=payload.threshold
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc

    return CompareEmbeddingsResponse(
        success=True,
        message="Embeddings compared successfully",
        data=ComparisonData(**match_res),
    )
