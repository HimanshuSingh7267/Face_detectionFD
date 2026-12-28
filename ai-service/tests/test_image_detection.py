"""Integration tests for MediaPipe FaceDetectorEngine and ImageProcessor."""
from pathlib import Path
import unittest
import cv2
import numpy as np
from app.detection.face_detector import FaceDetectorEngine
from app.detection.image_processor import ImageProcessor, InvalidImageError

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


class TestImageDetection(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.processor = ImageProcessor()

    @classmethod
    def tearDownClass(cls):
        cls.processor.close()

    def test_single_face_detection(self):
        data = (FIXTURES_DIR / "single_face.jpg").read_bytes()
        result, annotated = self.processor.process_bytes(
            data, filename="single_face.jpg", annotate=True
        )
        self.assertTrue(result.success)
        self.assertEqual(result.faceCount, 1)
        self.assertEqual(result.imageWidth, 512)
        self.assertEqual(result.imageHeight, 512)
        self.assertGreaterEqual(result.processingTime, 0)
        self.assertIsNotNone(annotated)

        face = result.faces[0]
        self.assertGreater(face.width, 0)
        self.assertGreater(face.height, 0)
        self.assertGreaterEqual(face.confidence, 0.5)
        self.assertLessEqual(face.confidence, 1.0)
        self.assertLessEqual(face.x + face.width, result.imageWidth)
        self.assertLessEqual(face.y + face.height, result.imageHeight)

    def test_multiple_faces_detection(self):
        data = (FIXTURES_DIR / "multi_face.jpg").read_bytes()
        result, _ = self.processor.process_bytes(data, filename="multi_face.jpg")
        self.assertTrue(result.success)
        self.assertEqual(result.faceCount, 2)
        for face in result.faces:
            self.assertGreater(face.width, 0)
            self.assertGreater(face.height, 0)
            self.assertGreaterEqual(face.confidence, 0.5)
            self.assertLessEqual(face.x + face.width, result.imageWidth)
            self.assertLessEqual(face.y + face.height, result.imageHeight)

    def test_no_face_detection(self):
        data = (FIXTURES_DIR / "no_face.jpg").read_bytes()
        result, _ = self.processor.process_bytes(data, filename="no_face.jpg")
        self.assertTrue(result.success)
        self.assertEqual(result.faceCount, 0)
        self.assertEqual(result.faces, [])

    def test_invalid_image_file(self):
        with self.assertRaises(InvalidImageError):
            self.processor.process_bytes(b"corrupted-not-an-image", filename="bad.jpg")

        with self.assertRaises(InvalidImageError):
            self.processor.process_bytes(b"\xff\xd8\xff\x00", filename="notes.txt")

    def test_empty_image_input(self):
        with self.assertRaises(InvalidImageError):
            self.processor.process_bytes(b"", filename="empty.jpg")

        with self.assertRaises(InvalidImageError):
            self.processor.process_array(np.array([], dtype=np.uint8))

    def test_different_resolutions_and_downscaling(self):
        img = cv2.imread(str(FIXTURES_DIR / "single_face.jpg"))
        small = cv2.resize(img, (256, 256))
        res_small, _ = self.processor.process_array(small)
        self.assertEqual((res_small.imageWidth, res_small.imageHeight), (256, 256))
        self.assertEqual(res_small.faceCount, 1)

        # Oversized image > 1920x1080 triggers proportional downscale + coordinate rescale
        large = cv2.resize(img, (2400, 1600))
        res_large, _ = self.processor.process_array(large)
        self.assertEqual((res_large.imageWidth, res_large.imageHeight), (2400, 1600))
        self.assertEqual(res_large.faceCount, 1)
        face = res_large.faces[0]
        self.assertGreater(face.width, 200)
        self.assertLessEqual(face.x + face.width, 2400)
        self.assertLessEqual(face.y + face.height, 1600)

    def test_configurable_confidence_threshold(self):
        img = cv2.imread(str(FIXTURES_DIR / "single_face.jpg"))
        with FaceDetectorEngine(min_detection_confidence=0.99) as strict_detector:
            with ImageProcessor(detector=strict_detector) as strict_proc:
                res, _ = strict_proc.process_array(img)
                self.assertEqual(res.faceCount, 0)


if __name__ == "__main__":
    unittest.main()
