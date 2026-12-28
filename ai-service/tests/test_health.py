"""Basic health endpoint tests for Phase 1."""
import unittest
from app.main import root
from app.api.health import health_check


class TestHealthEndpoints(unittest.TestCase):
    def test_root_endpoint(self):
        response = root()
        self.assertTrue(response["success"])
        self.assertEqual(response["service"], "FaceVision AI Service")

    def test_health_endpoint(self):
        response = health_check()
        self.assertTrue(response["success"])
        self.assertEqual(response["status"], "healthy")


if __name__ == "__main__":
    unittest.main()
