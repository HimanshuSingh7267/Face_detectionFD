"""Reusable MediaPipe Tasks FaceDetector wrapper."""
from pathlib import Path
from typing import Optional
import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions, vision
from app.core.config import DetectionConfig, detection_config
from app.detection.face_utils import extract_faces_from_detections
from app.schemas.detection_schema import DetectedFace


class FaceDetectorEngine:
    """Reusable MediaPipe FaceDetector supporting IMAGE and VIDEO running modes."""

    def __init__(
        self,
        model_path: Optional[Path | str] = None,
        min_detection_confidence: Optional[float] = None,
        min_suppression_threshold: Optional[float] = None,
        running_mode: vision.RunningMode = vision.RunningMode.IMAGE,
        config: DetectionConfig = detection_config,
    ) -> None:
        self.model_path = Path(model_path or config.model_path)
        if not self.model_path.exists():
            raise FileNotFoundError(
                f"MediaPipe face detection model not found at: {self.model_path}"
            )

        self.min_detection_confidence = (
            config.min_detection_confidence
            if min_detection_confidence is None
            else float(min_detection_confidence)
        )
        if not 0.0 <= self.min_detection_confidence <= 1.0:
            raise ValueError("min_detection_confidence must be between 0.0 and 1.0.")

        self.min_suppression_threshold = (
            config.min_suppression_threshold
            if min_suppression_threshold is None
            else float(min_suppression_threshold)
        )
        self.running_mode = running_mode
        self._last_timestamp_ms = -1

        options = vision.FaceDetectorOptions(
            base_options=BaseOptions(model_asset_path=str(self.model_path)),
            running_mode=self.running_mode,
            min_detection_confidence=self.min_detection_confidence,
            min_suppression_threshold=self.min_suppression_threshold,
        )
        self._detector = vision.FaceDetector.create_from_options(options)

    def _validate_and_convert(self, bgr_image: np.ndarray) -> tuple[mp.Image, int, int]:
        """Validate BGR image array and convert it to MediaPipe SRGB Image."""
        if bgr_image is None or not isinstance(bgr_image, np.ndarray):
            raise ValueError("Input image must be a valid NumPy ndarray.")
        if bgr_image.size == 0 or bgr_image.ndim != 3 or bgr_image.shape[2] != 3:
            raise ValueError(
                "Input image must be a non-empty 3-channel BGR image (H, W, 3)."
            )

        height, width = bgr_image.shape[:2]
        rgb_image = cv2.cvtColor(bgr_image, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_image)
        return mp_image, width, height

    def detect_faces(
        self,
        bgr_image: np.ndarray,
        scale_x: float = 1.0,
        scale_y: float = 1.0,
        original_width: Optional[int] = None,
        original_height: Optional[int] = None,
    ) -> list[DetectedFace]:
        """Detect faces in a single BGR image (IMAGE running mode)."""
        if self.running_mode != vision.RunningMode.IMAGE:
            raise RuntimeError(
                "detect_faces() requires RunningMode.IMAGE. Use detect_faces_video() for VIDEO mode."
            )

        mp_image, width, height = self._validate_and_convert(bgr_image)
        result = self._detector.detect(mp_image)
        target_w = original_width or width
        target_h = original_height or height
        return extract_faces_from_detections(
            result.detections,
            image_width=target_w,
            image_height=target_h,
            scale_x=scale_x,
            scale_y=scale_y,
        )

    def detect_faces_video(
        self,
        bgr_frame: np.ndarray,
        timestamp_ms: int,
    ) -> list[DetectedFace]:
        """Detect faces in a sequential video frame (VIDEO running mode)."""
        if self.running_mode != vision.RunningMode.VIDEO:
            raise RuntimeError(
                "detect_faces_video() requires RunningMode.VIDEO."
            )

        if timestamp_ms <= self._last_timestamp_ms:
            timestamp_ms = self._last_timestamp_ms + 1
        self._last_timestamp_ms = timestamp_ms

        mp_image, width, height = self._validate_and_convert(bgr_frame)
        result = self._detector.detect_for_video(mp_image, timestamp_ms)
        return extract_faces_from_detections(
            result.detections,
            image_width=width,
            image_height=height,
        )

    def close(self) -> None:
        """Release MediaPipe FaceDetector resources."""
        if getattr(self, "_detector", None) is not None:
            self._detector.close()
            self._detector = None

    def __enter__(self) -> "FaceDetectorEngine":
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.close()
