"""ArcFace ONNX embedding extraction engine."""
from pathlib import Path
from typing import Optional
import numpy as np
import onnxruntime as ort
from app.core.config import RecognitionConfig, recognition_config


class ArcFaceEmbedder:
    """Reusable ONNX Runtime ArcFace embedder producing L2-normalized 512-D vectors."""

    def __init__(
        self,
        model_path: Optional[Path | str] = None,
        config: RecognitionConfig = recognition_config,
    ) -> None:
        self.config = config
        self.model_path = Path(model_path or config.model_path)
        if not self.model_path.exists():
            raise FileNotFoundError(
                f"ArcFace ONNX model not found at: {self.model_path}"
            )

        self._session = ort.InferenceSession(
            str(self.model_path),
            providers=["CPUExecutionProvider"],
        )
        self._input_name = self._session.get_inputs()[0].name
        self._output_name = self._session.get_outputs()[0].name

    def extract_embedding(self, aligned_rgb_face: np.ndarray) -> np.ndarray:
        """Compute an L2-normalized 512-D embedding from an RGB (112, 112, 3) face."""
        if aligned_rgb_face is None or not isinstance(aligned_rgb_face, np.ndarray):
            raise ValueError("Input face must be a valid NumPy ndarray.")

        expected_h, expected_w = self.config.input_size
        if aligned_rgb_face.shape != (expected_h, expected_w, 3):
            raise ValueError(
                f"Expected aligned RGB face of shape ({expected_h}, {expected_w}, 3), "
                f"got {aligned_rgb_face.shape}."
            )

        tensor = (aligned_rgb_face.astype(np.float32) / 255.0)[None, ...]
        raw = self._session.run([self._output_name], {self._input_name: tensor})[0][0]
        norm = float(np.linalg.norm(raw))
        if norm == 0.0:
            raise RuntimeError("ArcFace model produced a zero-norm embedding.")
        return (raw / norm).astype(np.float32)

    def close(self) -> None:
        """Release ONNX Runtime session."""
        self._session = None

    def __enter__(self) -> "ArcFaceEmbedder":
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.close()
