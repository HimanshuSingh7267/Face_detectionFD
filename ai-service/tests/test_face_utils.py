"""Unit tests for face bounding-box utilities and annotation rendering."""
import unittest
import numpy as np
from app.detection.face_utils import (
    clamp_bbox,
    draw_face_annotations,
    relative_to_pixel_bbox,
)
from app.schemas.detection_schema import DetectedFace


class TestFaceUtils(unittest.TestCase):
    def test_clamp_bbox_stays_within_boundaries(self):
        x, y, w, h = clamp_bbox(-20, -10, 500, 400, image_width=300, image_height=200)
        self.assertEqual((x, y, w, h), (0, 0, 300, 200))

        x2, y2, w2, h2 = clamp_bbox(250, 150, 100, 100, image_width=300, image_height=200)
        self.assertEqual((x2, y2, w2, h2), (250, 150, 50, 50))

    def test_relative_to_pixel_bbox_accuracy(self):
        x, y, w, h = relative_to_pixel_bbox(0.25, 0.5, 0.25, 0.25, 800, 600)
        self.assertEqual((x, y, w, h), (200, 300, 200, 150))

    def test_draw_face_annotations_does_not_mutate_original(self):
        image = np.zeros((240, 320, 3), dtype=np.uint8)
        faces = [DetectedFace(x=50, y=40, width=80, height=90, confidence=0.95)]
        annotated = draw_face_annotations(image, faces, fps=29.8, copy=True)

        self.assertEqual(annotated.shape, image.shape)
        self.assertEqual(int(image.sum()), 0)
        self.assertGreater(int(annotated.sum()), 0)


if __name__ == "__main__":
    unittest.main()
