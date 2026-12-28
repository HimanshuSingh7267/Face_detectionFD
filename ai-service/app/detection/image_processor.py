"""Image validation, decoding, resizing, and face detection orchestration."""
from pathlib import Path
import time
from typing import Optional
import cv2
import numpy as np
from app.core.config import DetectionConfig, detection_config
from app.detection.face_detector import FaceDetectorEngine
from app.detection.face_utils import draw_face_annotations
from app.schemas.detection_schema import DetectionResponse


class InvalidImageError(ValueError):
    """Raised when an uploaded or supplied image is empty, corrupted, or unsupported."""


class ImageProcessingError(RuntimeError):
    """Raised when an unexpected error occurs while processing an image."""


def _detect_format_from_bytes(data: bytes) -> Optional[str]:
    """Sniff supported image format from magic bytes."""
    if data.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


class ImageProcessor:
    """Processes in-memory images through a reusable FaceDetectorEngine."""

    def __init__(
        self,
        detector: Optional[FaceDetectorEngine] = None,
        config: DetectionConfig = detection_config,
    ) -> None:
        self.config = config
        self._owns_detector = detector is None
        self._detector = detector or FaceDetectorEngine(config=config)

    def validate_format(
        self, image_bytes: bytes, filename: Optional[str] = None
    ) -> str:
        """Validate image byte payload and format against supported formats."""
        if not image_bytes:
            raise InvalidImageError("Image payload is empty.")
        if len(image_bytes) > self.config.max_image_size_bytes:
            raise InvalidImageError(
                f"Image size exceeds maximum allowed limit ({self.config.max_image_size_bytes} bytes)."
            )

        if filename:
            ext = Path(filename).suffix.lower().lstrip(".")
            if ext not in self.config.supported_image_formats:
                raise InvalidImageError(
                    f"Unsupported image format '.{ext}'. Supported: {', '.join(self.config.supported_image_formats)}."
                )

        detected = _detect_format_from_bytes(image_bytes)
        if detected is None or detected not in self.config.supported_image_formats:
            raise InvalidImageError(
                "Invalid or unsupported image file. Supported formats: JPG, JPEG, PNG, WEBP."
            )
        return detected

    def decode_image(self, image_bytes: bytes) -> np.ndarray:
        """Decode raw image bytes into an OpenCV BGR ndarray in memory."""
        np_buffer = np.frombuffer(image_bytes, dtype=np.uint8)
        image = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)
        if image is None or image.size == 0:
            raise InvalidImageError("Failed to decode image bytes; file may be corrupted.")
        return image

    def _prepare_for_detection(
        self, image: np.ndarray
    ) -> tuple[np.ndarray, float, float, int, int]:
        """Downscale oversized images proportionally while preserving scale factors."""
        orig_h, orig_w = image.shape[:2]
        if orig_w <= 0 or orig_h <= 0:
            raise InvalidImageError("Image dimensions must be positive.")

        max_w = self.config.max_image_width
        max_h = self.config.max_image_height

        if orig_w <= max_w and orig_h <= max_h:
            return image, 1.0, 1.0, orig_w, orig_h

        scale = min(max_w / orig_w, max_h / orig_h)
        new_w = max(1, int(round(orig_w * scale)))
        new_h = max(1, int(round(orig_h * scale)))
        resized = cv2.resize(image, (new_w, new_h), interpolation=cv2.INTER_AREA)
        return resized, orig_w / new_w, orig_h / new_h, orig_w, orig_h

    def process_array(
        self, image: np.ndarray, annotate: bool = False
    ) -> tuple[DetectionResponse, Optional[np.ndarray]]:
        """Run face detection on a BGR ndarray and return structured results."""
        if image is None or not isinstance(image, np.ndarray) or image.size == 0:
            raise InvalidImageError("Input image array is empty or invalid.")
        if image.ndim != 3 or image.shape[2] != 3:
            raise InvalidImageError("Input image must be a 3-channel BGR array.")

        start = time.perf_counter()
        try:
            det_img, scale_x, scale_y, orig_w, orig_h = self._prepare_for_detection(image)
            faces = self._detector.detect_faces(
                det_img,
                scale_x=scale_x,
                scale_y=scale_y,
                original_width=orig_w,
                original_height=orig_h,
            )
            annotated = draw_face_annotations(image, faces) if annotate else None
        except InvalidImageError:
            raise
        except Exception as exc:
            raise ImageProcessingError(f"Error processing image: {exc}") from exc

        elapsed_ms = max(0, int(round((time.perf_counter() - start) * 1000)))
        response = DetectionResponse(
            success=True,
            faceCount=len(faces),
            imageWidth=orig_w,
            imageHeight=orig_h,
            faces=faces,
            processingTime=elapsed_ms,
        )
        return response, annotated

    def process_bytes(
        self,
        image_bytes: bytes,
        filename: Optional[str] = None,
        annotate: bool = False,
    ) -> tuple[DetectionResponse, Optional[np.ndarray]]:
        """Validate, decode, and detect faces from in-memory image bytes."""
        self.validate_format(image_bytes, filename=filename)
        image = self.decode_image(image_bytes)
        return self.process_array(image, annotate=annotate)

    def close(self) -> None:
        """Release detector if owned by this processor."""
        if self._owns_detector and self._detector is not None:
            self._detector.close()
            self._detector = None

    def __enter__(self) -> "ImageProcessor":
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.close()
