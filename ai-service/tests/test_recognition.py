"""Unit tests for ArcFace alignment, embedding extraction, and similarity matching."""
from pathlib import Path
import unittest
import cv2
import numpy as np
from app.detection.image_processor import ImageProcessor
from app.recognition.face_aligner import align_and_crop_face
from app.recognition.face_embedder import ArcFaceEmbedder
from app.recognition.face_matcher import (
    compare_embeddings,
    cosine_similarity,
    euclidean_distance,
    find_best_match,
)

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


class TestRecognitionEngine(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.processor = ImageProcessor()
        cls.embedder = ArcFaceEmbedder()

    @classmethod
    def tearDownClass(cls):
        cls.embedder.close()
        cls.processor.close()

    def test_extract_512d_l2_normalized_embedding(self):
        img = cv2.imread(str(FIXTURES_DIR / "single_face.jpg"))
        det, _ = self.processor.process_array(img)
        self.assertEqual(det.faceCount, 1)

        aligned = align_and_crop_face(img, det.faces[0])
        self.assertEqual(aligned.shape, (112, 112, 3))

        emb = self.embedder.extract_embedding(aligned)
        self.assertEqual(emb.shape, (512,))
        self.assertAlmostEqual(float(np.linalg.norm(emb)), 1.0, places=4)

    def test_same_vs_different_face_similarity(self):
        img1 = cv2.imread(str(FIXTURES_DIR / "single_face.jpg"))
        img2 = cv2.imread(str(FIXTURES_DIR / "multi_face.jpg"))

        det1, _ = self.processor.process_array(img1)
        det2, _ = self.processor.process_array(img2)

        crop1 = align_and_crop_face(img1, det1.faces[0])
        crop1_flip = cv2.flip(crop1, 1)
        crop2 = align_and_crop_face(img2, det2.faces[0])

        emb1 = self.embedder.extract_embedding(crop1)
        emb1_flip = self.embedder.extract_embedding(crop1_flip)
        emb2 = self.embedder.extract_embedding(crop2)

        same_res = compare_embeddings(emb1, emb1_flip, threshold=0.45)
        diff_res = compare_embeddings(emb1, emb2, threshold=0.45)

        self.assertTrue(same_res["isMatch"])
        self.assertFalse(diff_res["isMatch"])
        self.assertGreater(same_res["similarity"], diff_res["similarity"])
        self.assertLess(same_res["distance"], diff_res["distance"])

    def test_matcher_utilities_and_validation(self):
        v1 = [1.0, 0.0, 0.0]
        v2 = [0.0, 1.0, 0.0]
        self.assertAlmostEqual(cosine_similarity(v1, v1), 1.0, places=5)
        self.assertAlmostEqual(cosine_similarity(v1, v2), 0.0, places=5)
        self.assertAlmostEqual(euclidean_distance(v1, v2), float(np.sqrt(2)), places=4)

        best = find_best_match(
            v1,
            [
                {"label": "Alice", "embedding": [0.95, 0.05, 0.0]},
                {"label": "Bob", "embedding": v2},
            ],
            threshold=0.8,
        )
        self.assertIsNotNone(best)
        self.assertEqual(best["label"], "Alice")

        with self.assertRaises(ValueError):
            cosine_similarity([1.0, 2.0], [1.0, 2.0, 3.0])

        with self.assertRaises(ValueError):
            cosine_similarity([0.0, 0.0], [1.0, 0.0])


if __name__ == "__main__":
    unittest.main()
