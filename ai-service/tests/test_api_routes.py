"""Automated FastAPI endpoint, error-handling, concurrency, and lifecycle tests."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2
from fastapi.testclient import TestClient
import numpy as np
import pytest
from app.main import app

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


_MODULE_REFS = []


@pytest.fixture(scope="module")
def client():
    from concurrent.futures import ThreadPoolExecutor
    from app.core.config import settings
    from app.detection.face_detector import FaceDetectorEngine
    from app.detection.image_processor import ImageProcessor
    from app.recognition.face_embedder import ArcFaceEmbedder

    executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="test-mp-worker")
    detector = executor.submit(
        lambda: FaceDetectorEngine(config=settings.detection)
    ).result()
    processor = ImageProcessor(detector=detector, config=settings.detection)
    embedder = ArcFaceEmbedder(config=settings.recognition)
    _MODULE_REFS.append((detector, processor, embedder, executor))
    app.state.detection_executor = executor
    app.state.detector = detector
    app.state.image_processor = processor
    app.state.detector_ready = True
    app.state.embedder = embedder
    app.state.recognition_ready = True

    test_client = TestClient(app)
    yield test_client

    app.state.detector_ready = False
    app.state.recognition_ready = False
    app.state.embedder = None
    app.state.image_processor = None
    app.state.detector = None
    executor.shutdown(wait=True)
    app.state.detection_executor = None


def test_health_and_readiness(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["service"] == "FaceVision AI Service"
    assert body["status"] == "healthy"
    assert body["version"] == "1.0.0"
    assert body["ready"] is True
    assert body["detectorInitialized"] is True

    ready_res = client.get("/health/ready")
    assert ready_res.status_code == 200
    assert ready_res.json()["ready"] is True


def test_service_unavailable_when_detector_not_ready(client: TestClient):
    original_ready = app.state.detector_ready
    app.state.detector_ready = False
    try:
        ready_res = client.get("/health/ready")
        assert ready_res.status_code == 503

        data = (FIXTURES_DIR / "single_face.jpg").read_bytes()
        detect_res = client.post(
            "/api/v1/detect/image",
            files={"file": ("single_face.jpg", data, "image/jpeg")},
        )
        assert detect_res.status_code == 503
    finally:
        app.state.detector_ready = original_ready


def test_detect_image_single_face(client: TestClient):
    data = (FIXTURES_DIR / "single_face.jpg").read_bytes()
    res = client.post(
        "/api/v1/detect/image",
        files={"file": ("single_face.jpg", data, "image/jpeg")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["faceCount"] == 1
    assert body["data"]["imageWidth"] == 512
    assert body["data"]["imageHeight"] == 512
    assert body["data"]["processingTime"] >= 0
    face = body["data"]["faces"][0]
    assert face["faceId"] == 1
    assert face["width"] > 0 and face["height"] > 0
    assert 0.5 <= face["confidence"] <= 1.0


def test_detect_image_multiple_faces(client: TestClient):
    data = (FIXTURES_DIR / "multi_face.jpg").read_bytes()
    res = client.post(
        "/api/v1/detect/image",
        files={"file": ("multi_face.jpg", data, "image/jpeg")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["data"]["faceCount"] == 2
    assert [f["faceId"] for f in body["data"]["faces"]] == [1, 2]
    assert body["data"]["imageWidth"] == 1126
    assert body["data"]["imageHeight"] == 661


def test_detect_image_no_faces(client: TestClient):
    data = (FIXTURES_DIR / "no_face.jpg").read_bytes()
    res = client.post(
        "/api/v1/detect/image",
        files={"file": ("no_face.jpg", data, "image/jpeg")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["data"]["faceCount"] == 0
    assert body["data"]["faces"] == []


def test_detect_image_error_cases(client: TestClient):
    # Empty file -> 400
    empty_res = client.post(
        "/api/v1/detect/image",
        files={"file": ("empty.jpg", b"", "image/jpeg")},
    )
    assert empty_res.status_code == 400

    # Corrupted image bytes -> 400
    bad_res = client.post(
        "/api/v1/detect/image",
        files={"file": ("corrupt.jpg", b"not-a-real-image", "image/jpeg")},
    )
    assert bad_res.status_code == 400

    # Unsupported file extension -> 415
    txt_res = client.post(
        "/api/v1/detect/image",
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert txt_res.status_code == 415

    # Missing file -> 422
    missing_res = client.post("/api/v1/detect/image")
    assert missing_res.status_code == 422


def test_detect_image_oversized_returns_413(client: TestClient):
    from app.core.config import DetectionConfig, Settings
    from app.dependencies import get_settings

    oversized_bytes = b"\xff\xd8\xff" + b"0" * 2048
    small_limit_settings = Settings(
        detection=DetectionConfig(max_image_size_bytes=1024, max_image_size_mb=0.001)
    )
    app.dependency_overrides[get_settings] = lambda: small_limit_settings
    try:
        res = client.post(
            "/api/v1/detect/image",
            files={"file": ("big.jpg", oversized_bytes, "image/jpeg")},
        )
        assert res.status_code == 413
    finally:
        app.dependency_overrides.pop(get_settings, None)


def test_detect_image_annotated(client: TestClient):
    data = (FIXTURES_DIR / "multi_face.jpg").read_bytes()
    res = client.post(
        "/api/v1/detect/image/annotated",
        files={"file": ("multi_face.jpg", data, "image/jpeg")},
    )
    assert res.status_code == 200
    assert res.headers["content-type"] == "image/jpeg"
    assert res.headers["x-face-count"] == "2"

    decoded = cv2.imdecode(np.frombuffer(res.content, dtype=np.uint8), cv2.IMREAD_COLOR)
    assert decoded is not None
    assert decoded.shape == (661, 1126, 3)


def test_detect_frame(client: TestClient):
    data = (FIXTURES_DIR / "multi_face.jpg").read_bytes()
    res = client.post(
        "/api/v1/detect/frame",
        files={"file": ("frame.jpg", data, "image/jpeg")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["faceCount"] == 2
    assert body["data"]["processingTime"] >= 0


def test_concurrent_detection_requests(client: TestClient):
    single_bytes = (FIXTURES_DIR / "single_face.jpg").read_bytes()
    multi_bytes = (FIXTURES_DIR / "multi_face.jpg").read_bytes()

    def call_image(payload: bytes, name: str):
        return client.post(
            "/api/v1/detect/image",
            files={"file": (name, payload, "image/jpeg")},
        )

    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = [
            pool.submit(call_image, single_bytes, "single.jpg"),
            pool.submit(call_image, multi_bytes, "multi.jpg"),
            pool.submit(call_image, single_bytes, "single2.jpg"),
            pool.submit(call_image, multi_bytes, "multi2.jpg"),
        ]
        results = [f.result() for f in futures]

    assert all(r.status_code == 200 for r in results)
    assert [r.json()["data"]["faceCount"] for r in results] == [1, 2, 1, 2]


def test_swagger_and_redoc_docs(client: TestClient):
    assert client.get("/docs").status_code == 200
    assert client.get("/redoc").status_code == 200
    openapi = client.get("/openapi.json")
    assert openapi.status_code == 200
    paths = openapi.json()["paths"]
    assert "/health" in paths
    assert "/api/v1/detect/image" in paths
    assert "/api/v1/detect/image/annotated" in paths
    assert "/api/v1/detect/frame" in paths
    assert "/api/v1/recognition/embed" in paths
    assert "/api/v1/recognition/compare-images" in paths
    assert "/api/v1/recognition/compare-embeddings" in paths
    assert "/api/v1/liveness/health" in paths
    assert "/api/v1/liveness/analyze" in paths


def test_recognition_embed_and_compare(client: TestClient):
    single_bytes = (FIXTURES_DIR / "single_face.jpg").read_bytes()
    multi_bytes = (FIXTURES_DIR / "multi_face.jpg").read_bytes()
    no_face_bytes = (FIXTURES_DIR / "no_face.jpg").read_bytes()

    # Extract embeddings for single face
    emb_res = client.post(
        "/api/v1/recognition/embed",
        files={"file": ("single_face.jpg", single_bytes, "image/jpeg")},
    )
    assert emb_res.status_code == 200
    emb_body = emb_res.json()
    assert emb_body["data"]["faceCount"] == 1
    assert emb_body["data"]["embeddingDim"] == 512
    emb1 = emb_body["data"]["faces"][0]["embedding"]
    assert len(emb1) == 512

    # Compare same image -> match
    same_cmp = client.post(
        "/api/v1/recognition/compare-images",
        files={
            "image1": ("single1.jpg", single_bytes, "image/jpeg"),
            "image2": ("single2.jpg", single_bytes, "image/jpeg"),
        },
    )
    assert same_cmp.status_code == 200
    assert same_cmp.json()["data"]["comparison"]["isMatch"] is True
    assert same_cmp.json()["data"]["comparison"]["similarity"] >= 0.99

    # Compare two different people -> non-match
    diff_cmp = client.post(
        "/api/v1/recognition/compare-images",
        files={
            "image1": ("single.jpg", single_bytes, "image/jpeg"),
            "image2": ("multi.jpg", multi_bytes, "image/jpeg"),
        },
    )
    assert diff_cmp.status_code == 200
    assert diff_cmp.json()["data"]["comparison"]["isMatch"] is False

    # No face in image1 -> 400
    no_face_cmp = client.post(
        "/api/v1/recognition/compare-images",
        files={
            "image1": ("no_face.jpg", no_face_bytes, "image/jpeg"),
            "image2": ("single.jpg", single_bytes, "image/jpeg"),
        },
    )
    assert no_face_cmp.status_code == 400

    # Direct embedding vector comparison
    vec_cmp = client.post(
        "/api/v1/recognition/compare-embeddings",
        json={"embedding1": emb1, "embedding2": emb1, "threshold": 0.5},
    )
    assert vec_cmp.status_code == 200
    assert vec_cmp.json()["data"]["isMatch"] is True


def test_liveness_health_and_analyze(client: TestClient):
    h = client.get("/api/v1/liveness/health")
    assert h.status_code == 200
    assert h.json()["ready"] is True

    single_bytes = (FIXTURES_DIR / "single_face.jpg").read_bytes()
    # Static identical frames -> failed liveness
    static_res = client.post(
        "/api/v1/liveness/analyze",
        data={"challengeType": "center_steady"},
        files=[
            ("frames", ("f1.jpg", single_bytes, "image/jpeg")),
            ("frames", ("f2.jpg", single_bytes, "image/jpeg")),
        ],
    )
    assert static_res.status_code == 200
    assert static_res.json()["liveness"]["status"] == "failed"
