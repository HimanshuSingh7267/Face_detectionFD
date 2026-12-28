import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parents[2]
DEFAULT_MODEL_PATH = BASE_DIR / "models" / "blaze_face_short_range.tflite"
DEFAULT_ARCFACE_MODEL_PATH = BASE_DIR / "models" / "arcface.onnx"

REQUIRED_ENV_VARS = ["PORT"]


def validate_env() -> None:
    """Validate that required environment variables are present and well-formed."""
    missing = [key for key in REQUIRED_ENV_VARS if not os.getenv(key)]
    if missing:
        raise RuntimeError(
            f"Missing required environment variables: {', '.join(missing)}. "
            "Check ai-service/.env against ai-service/.env.example."
        )

    confidence = float(os.getenv("MIN_DETECTION_CONFIDENCE", "0.5"))
    if not 0.0 <= confidence <= 1.0:
        raise RuntimeError("MIN_DETECTION_CONFIDENCE must be between 0.0 and 1.0.")

    rec_thresh = float(os.getenv("RECOGNITION_SIMILARITY_THRESHOLD", "0.45"))
    if not 0.0 <= rec_thresh <= 1.0:
        raise RuntimeError("RECOGNITION_SIMILARITY_THRESHOLD must be between 0.0 and 1.0.")

    max_mb = float(os.getenv("MAX_IMAGE_SIZE_MB", "10"))
    if max_mb <= 0:
        raise RuntimeError("MAX_IMAGE_SIZE_MB must be greater than 0.")


def _resolve_max_image_bytes() -> int:
    if os.getenv("MAX_IMAGE_SIZE_BYTES"):
        return int(os.getenv("MAX_IMAGE_SIZE_BYTES"))
    max_mb = float(os.getenv("MAX_IMAGE_SIZE_MB", "10"))
    return int(max_mb * 1024 * 1024)


@dataclass(frozen=True)
class DetectionConfig:
    """Configuration for MediaPipe face detection and media processing."""

    model_path: Path = Path(os.getenv("FACE_MODEL_PATH", str(DEFAULT_MODEL_PATH)))
    min_detection_confidence: float = float(
        os.getenv("MIN_DETECTION_CONFIDENCE", "0.5")
    )
    min_suppression_threshold: float = float(
        os.getenv("MIN_SUPPRESSION_THRESHOLD", "0.3")
    )
    max_image_width: int = int(os.getenv("MAX_IMAGE_WIDTH", "1920"))
    max_image_height: int = int(os.getenv("MAX_IMAGE_HEIGHT", "1080"))
    max_image_size_mb: float = float(os.getenv("MAX_IMAGE_SIZE_MB", "10"))
    max_image_size_bytes: int = _resolve_max_image_bytes()
    supported_image_formats: tuple[str, ...] = ("jpg", "jpeg", "png", "webp")
    webcam_device_index: int = int(os.getenv("WEBCAM_DEVICE_INDEX", "0"))
    webcam_width: int = int(os.getenv("WEBCAM_WIDTH", "640"))
    webcam_height: int = int(os.getenv("WEBCAM_HEIGHT", "480"))
    frame_skip: int = int(os.getenv("FRAME_SKIP", "1"))


@dataclass(frozen=True)
class RecognitionConfig:
    """Configuration for ArcFace face embedding and similarity matching."""

    model_path: Path = Path(
        os.getenv("ARCFACE_MODEL_PATH", str(DEFAULT_ARCFACE_MODEL_PATH))
    )
    input_size: tuple[int, int] = (112, 112)
    embedding_dim: int = 512
    similarity_threshold: float = float(
        os.getenv("RECOGNITION_SIMILARITY_THRESHOLD", "0.45")
    )


@dataclass(frozen=True)
class Settings:
    """Application-level settings for FaceVision AI Service."""

    app_name: str = os.getenv("APP_NAME", "FaceVision AI Service")
    api_version: str = "1.0.0"
    api_prefix: str = "/api/v1"
    app_env: str = os.getenv("ENVIRONMENT", os.getenv("APP_ENV", "development"))
    host: str = os.getenv("HOST", "127.0.0.1")
    port: int = int(os.getenv("PORT", "8000"))
    cors_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5000,http://localhost:5173,http://127.0.0.1:5000,http://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    )
    detection: DetectionConfig = DetectionConfig()
    recognition: RecognitionConfig = RecognitionConfig()


settings = Settings()
detection_config = settings.detection
recognition_config = settings.recognition
