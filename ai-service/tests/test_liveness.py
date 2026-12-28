"""Unit tests for multi-frame liveness detection and attack resistance."""
from pathlib import Path
import unittest
import cv2
import numpy as np
from app.detection.image_processor import ImageProcessor
from app.liveness.liveness_detector import LivenessDetector

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


def _shift_image(img: np.ndarray, dx: int) -> np.ndarray:
    matrix = np.float32([[1, 0, dx], [0, 1, 0]])
    return cv2.warpAffine(
        img, matrix, (img.shape[1], img.shape[0]), borderMode=cv2.BORDER_REFLECT_101
    )


class TestLivenessDetector(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.processor = ImageProcessor()
        cls.liveness = LivenessDetector()

    @classmethod
    def tearDownClass(cls):
        cls.processor.close()

    def test_genuine_shifted_sequence_passes(self):
        base = cv2.imread(str(FIXTURES_DIR / "single_face.jpg"))
        frames = [base, _shift_image(base, -12), _shift_image(base, -24)]
        res = self.liveness.evaluate(frames, "turn_left", self.processor)
        self.assertEqual(res["status"], "passed")
        self.assertTrue(res["challengeCompleted"])
        self.assertGreaterEqual(res["confidence"], 0.75)

    def test_static_photo_replay_rejected(self):
        base = cv2.imread(str(FIXTURES_DIR / "single_face.jpg"))
        frames = [base.copy(), base.copy(), base.copy()]
        res = self.liveness.evaluate(frames, "center_steady", self.processor)
        self.assertEqual(res["status"], "failed")
        self.assertFalse(res["challengeCompleted"])

    def test_multiple_faces_rejected(self):
        multi = cv2.imread(str(FIXTURES_DIR / "multi_face.jpg"))
        res = self.liveness.evaluate(
            [multi, _shift_image(multi, 10)], "center_steady", self.processor
        )
        self.assertEqual(res["status"], "failed")
        self.assertFalse(res["challengeCompleted"])

    def test_no_face_rejected(self):
        no_face = cv2.imread(str(FIXTURES_DIR / "no_face.jpg"))
        res = self.liveness.evaluate(
            [no_face, _shift_image(no_face, 10)], "center_steady", self.processor
        )
        self.assertEqual(res["status"], "failed")
        self.assertFalse(res["challengeCompleted"])

    def test_single_frame_is_inconclusive(self):
        base = cv2.imread(str(FIXTURES_DIR / "single_face.jpg"))
        res = self.liveness.evaluate([base], "center_steady", self.processor)
        self.assertEqual(res["status"], "inconclusive")
        self.assertFalse(res["challengeCompleted"])


if __name__ == "__main__":
    unittest.main()
