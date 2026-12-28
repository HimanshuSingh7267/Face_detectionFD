"""Webcam and continuous video frame face detection processor."""
import time
from typing import Callable, Optional
import cv2
import numpy as np
from mediapipe.tasks.python import vision
from app.core.config import DetectionConfig, detection_config
from app.detection.face_detector import FaceDetectorEngine
from app.detection.face_utils import draw_face_annotations
from app.schemas.detection_schema import DetectedFace


class CameraUnavailableError(RuntimeError):
    """Raised when the webcam cannot be opened or permission is denied."""


class CameraDisconnectedError(RuntimeError):
    """Raised when an active webcam disconnects unexpectedly during capture."""


class VideoProcessor:
    """Manages webcam capture and real-time face detection with resource safety."""

    def __init__(
        self,
        device_index: Optional[int] = None,
        detector: Optional[FaceDetectorEngine] = None,
        capture_factory: Optional[Callable[[int], object]] = None,
        config: DetectionConfig = detection_config,
    ) -> None:
        self.config = config
        self.device_index = (
            config.webcam_device_index if device_index is None else int(device_index)
        )
        self._capture_factory = capture_factory or cv2.VideoCapture
        self._owns_detector = detector is None
        self._detector = detector or FaceDetectorEngine(
            running_mode=vision.RunningMode.VIDEO,
            config=config,
        )
        self._cap = None
        self._running = False
        self._frame_index = 0
        self._last_faces: list[DetectedFace] = []
        self._last_frame_time: Optional[float] = None
        self._fps: float = 0.0

    def is_running(self) -> bool:
        """Return whether the webcam stream is currently active."""
        return self._running and self._cap is not None

    def start(self) -> None:
        """Open the webcam device and configure capture resolution."""
        if self.is_running():
            return

        try:
            cap = self._capture_factory(self.device_index)
        except PermissionError as exc:
            raise CameraUnavailableError(
                f"Permission denied accessing webcam index {self.device_index}."
            ) from exc
        except Exception as exc:
            raise CameraUnavailableError(
                f"Failed to initialize webcam index {self.device_index}: {exc}"
            ) from exc

        if cap is None or not cap.isOpened():
            if cap is not None:
                cap.release()
            raise CameraUnavailableError(
                f"Webcam index {self.device_index} is unavailable or permission was denied."
            )

        cap.set(cv2.CAP_PROP_FRAME_WIDTH, self.config.webcam_width)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, self.config.webcam_height)
        self._cap = cap
        self._running = True
        self._frame_index = 0
        self._last_faces = []
        self._last_frame_time = time.perf_counter()
        self._fps = 0.0

    def stop(self) -> None:
        """Stop capture and release camera resources."""
        self._running = False
        if self._cap is not None:
            try:
                self._cap.release()
            finally:
                self._cap = None

    def close(self) -> None:
        """Stop camera and release detector resources."""
        try:
            self.stop()
        finally:
            if self._owns_detector and self._detector is not None:
                self._detector.close()
                self._detector = None

    def read_and_process_frame(
        self, annotate: bool = True
    ) -> tuple[np.ndarray, list[DetectedFace], float]:
        """Read one frame, run detection (respecting frame_skip), and annotate."""
        if not self.is_running():
            raise CameraUnavailableError("Webcam is not started. Call start() first.")

        ok, frame = self._cap.read()
        if not ok or frame is None or frame.size == 0:
            self.stop()
            raise CameraDisconnectedError(
                f"Webcam index {self.device_index} disconnected or returned an empty frame."
            )

        now = time.perf_counter()
        if self._last_frame_time is not None:
            delta = now - self._last_frame_time
            if delta > 0:
                inst_fps = 1.0 / delta
                self._fps = inst_fps if self._fps == 0.0 else (0.8 * self._fps + 0.2 * inst_fps)
        self._last_frame_time = now

        frame_skip = max(1, self.config.frame_skip)
        if self._frame_index % frame_skip == 0:
            timestamp_ms = int(now * 1000)
            self._last_faces = self._detector.detect_faces_video(frame, timestamp_ms)
        self._frame_index += 1

        output_frame = (
            draw_face_annotations(frame, self._last_faces, fps=self._fps)
            if annotate
            else frame
        )
        return output_frame, self._last_faces, round(self._fps, 1)

    def run_stream(
        self,
        max_frames: Optional[int] = None,
        show_window: bool = True,
        on_frame: Optional[Callable[[np.ndarray, list[DetectedFace], float], None]] = None,
    ) -> None:
        """Continuously process webcam frames until stopped, max_frames, or 'q' key."""
        self.start()
        processed = 0
        try:
            while self.is_running():
                if max_frames is not None and processed >= max_frames:
                    break

                annotated, faces, fps = self.read_and_process_frame(annotate=True)
                processed += 1

                if on_frame is not None:
                    on_frame(annotated, faces, fps)

                if show_window:
                    cv2.imshow("FaceVision — Live Detection (Press 'q' to quit)", annotated)
                    if cv2.waitKey(1) & 0xFF == ord("q"):
                        break
        finally:
            self.stop()
            if show_window:
                cv2.destroyAllWindows()

    def __enter__(self) -> "VideoProcessor":
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.close()
