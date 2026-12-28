"""Unit and hardware-check tests for VideoProcessor."""
from pathlib import Path
import unittest
import cv2
from mediapipe.tasks.python import vision
from app.detection.face_detector import FaceDetectorEngine
from app.detection.video_processor import (
    CameraDisconnectedError,
    CameraUnavailableError,
    VideoProcessor,
)

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


class _FakeCapture:
    """In-memory VideoCapture mock for deterministic stream & disconnect tests."""

    def __init__(self, frames, opened=True):
        self._frames = list(frames)
        self._opened = opened
        self.released = False

    def isOpened(self):
        return self._opened

    def set(self, prop, value):
        return True

    def read(self):
        if not self._frames:
            return False, None
        return True, self._frames.pop(0)

    def release(self):
        self.released = True
        self._opened = False


class TestVideoProcessor(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.detector = FaceDetectorEngine(running_mode=vision.RunningMode.VIDEO)

    @classmethod
    def tearDownClass(cls):
        cls.detector.close()

    def test_unavailable_camera_raises_error(self):
        fake_cap = _FakeCapture([], opened=False)
        with VideoProcessor(
            detector=self.detector, capture_factory=lambda _idx: fake_cap
        ) as vp:
            with self.assertRaises(CameraUnavailableError):
                vp.start()
        self.assertTrue(fake_cap.released)

    def test_permission_error_raises_camera_unavailable(self):
        def deny_permission(_idx):
            raise PermissionError("Camera access denied")

        with VideoProcessor(detector=self.detector, capture_factory=deny_permission) as vp:
            with self.assertRaises(CameraUnavailableError):
                vp.start()

    def test_unexpected_disconnection_releases_resources(self):
        frame = cv2.imread(str(FIXTURES_DIR / "single_face.jpg"))
        fake_cap = _FakeCapture([frame], opened=True)

        with VideoProcessor(
            detector=self.detector, capture_factory=lambda _idx: fake_cap
        ) as vp:
            vp.start()
            annotated, faces, fps = vp.read_and_process_frame()
            self.assertEqual(len(faces), 1)
            self.assertGreaterEqual(fps, 0.0)
            self.assertEqual(annotated.shape, frame.shape)

            # Second read hits end-of-stream / disconnect
            with self.assertRaises(CameraDisconnectedError):
                vp.read_and_process_frame()

        self.assertTrue(fake_cap.released)

    def test_continuous_stream_processing(self):
        frame = cv2.imread(str(FIXTURES_DIR / "multi_face.jpg"))
        fake_cap = _FakeCapture([frame, frame, frame], opened=True)
        seen_counts = []

        with VideoProcessor(
            detector=self.detector, capture_factory=lambda _idx: fake_cap
        ) as vp:
            vp.run_stream(
                max_frames=3,
                show_window=False,
                on_frame=lambda _img, faces, _fps: seen_counts.append(len(faces)),
            )

        self.assertEqual(seen_counts, [2, 2, 2])
        self.assertTrue(fake_cap.released)

    def test_face_counter_updates_and_fps_calculation(self):
        f_one = cv2.imread(str(FIXTURES_DIR / "single_face.jpg"))
        f_two = cv2.imread(str(FIXTURES_DIR / "multi_face.jpg"))
        f_zero = cv2.imread(str(FIXTURES_DIR / "no_face.jpg"))
        fake_cap = _FakeCapture([f_one, f_two, f_zero], opened=True)
        seen_counts = []
        seen_fps = []

        vp = VideoProcessor(
            detector=self.detector, capture_factory=lambda _idx: fake_cap
        )
        try:
            vp.run_stream(
                max_frames=3,
                show_window=False,
                on_frame=lambda _img, faces, fps: (
                    seen_counts.append(len(faces)),
                    seen_fps.append(fps),
                ),
            )
        finally:
            vp.close()

        self.assertEqual(seen_counts, [1, 2, 0])
        self.assertTrue(all(fps > 0.0 for fps in seen_fps))
        self.assertTrue(fake_cap.released)

    def test_real_webcam_availability_check(self):
        """Probe hardware webcam; skips live capture assertion if no camera is present."""
        cap = cv2.VideoCapture(0)
        has_camera = cap is not None and cap.isOpened()
        if cap is not None:
            cap.release()
        if not has_camera:
            self.skipTest("No physical webcam available in this environment.")

        with VideoProcessor(device_index=0) as vp:
            vp.start()
            annotated, faces, _fps = vp.read_and_process_frame()
            self.assertIsNotNone(annotated)
            self.assertIsInstance(faces, list)


if __name__ == "__main__":
    unittest.main()
