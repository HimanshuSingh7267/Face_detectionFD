"""Service wrapper for liveness analysis."""
from app.detection.image_processor import ImageProcessor
from app.liveness.liveness_detector import LivenessDetector


class LivenessService:
    """Coordinates frame decoding and liveness evaluation."""

    def __init__(self) -> None:
        self._detector = LivenessDetector()

    def analyze_bytes(
        self,
        frame_bytes_list: list[tuple[bytes, str | None]],
        challenge_type: str,
        processor: ImageProcessor,
    ) -> dict:
        frames_bgr = []
        for raw_bytes, filename in frame_bytes_list:
            processor.validate_format(raw_bytes, filename=filename)
            frames_bgr.append(processor.decode_image(raw_bytes))

        return self._detector.evaluate(
            frames_bgr=frames_bgr,
            challenge_type=challenge_type,
            processor=processor,
        )
