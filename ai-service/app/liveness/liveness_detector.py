"""Liveness evaluation logic combining temporal consistency and challenge response."""
from app.detection.image_processor import ImageProcessor
from app.liveness.challenge_generator import is_valid_challenge
from app.liveness.frame_analyzer import analyze_frame_sequence

MIN_FRAMES_REQUIRED = 2
MIN_TEMPORAL_PIXEL_DIFF = 0.35
MIN_DIRECTIONAL_SHIFT = 0.015


class LivenessDetector:
    """Evaluates multi-frame liveness and challenge completion."""

    def evaluate(
        self,
        frames_bgr: list,
        challenge_type: str,
        processor: ImageProcessor,
    ) -> dict:
        if not is_valid_challenge(challenge_type):
            return {
                "status": "inconclusive",
                "confidence": 0.0,
                "challengeCompleted": False,
                "reason": f"Unsupported liveness challenge '{challenge_type}'.",
                "framesAnalyzed": len(frames_bgr),
            }

        if len(frames_bgr) < MIN_FRAMES_REQUIRED:
            return {
                "status": "inconclusive",
                "confidence": 0.0,
                "challengeCompleted": False,
                "reason": f"At least {MIN_FRAMES_REQUIRED} frames are required for temporal liveness analysis.",
                "framesAnalyzed": len(frames_bgr),
            }

        stats = analyze_frame_sequence(frames_bgr, processor)
        if not stats["ok"]:
            return {
                "status": stats["status"],
                "confidence": 0.0,
                "challengeCompleted": False,
                "reason": stats["reason"],
                "framesAnalyzed": len(frames_bgr),
            }

        # Flag completely static/identical frame replays (e.g., static photo replay)
        if stats["meanTemporalDiff"] < MIN_TEMPORAL_PIXEL_DIFF:
            return {
                "status": "failed",
                "confidence": 0.15,
                "challengeCompleted": False,
                "reason": "Frames are nearly identical; natural temporal variation was not detected.",
                "framesAnalyzed": stats["framesAnalyzed"],
            }

        net_shift = stats["netShiftX"]
        if challenge_type == "turn_left":
            challenge_ok = abs(net_shift) >= MIN_DIRECTIONAL_SHIFT or stats["maxCenterShiftX"] >= MIN_DIRECTIONAL_SHIFT
        elif challenge_type == "turn_right":
            challenge_ok = abs(net_shift) >= MIN_DIRECTIONAL_SHIFT or stats["maxCenterShiftX"] >= MIN_DIRECTIONAL_SHIFT
        else:
            # center_steady: face stays centered with natural micro-motion
            challenge_ok = 0.2 <= stats["lastCenterX"] <= 0.8

        if not challenge_ok:
            return {
                "status": "inconclusive",
                "confidence": round(min(0.6, stats["meanConfidence"] * 0.6), 2),
                "challengeCompleted": False,
                "reason": "Liveness challenge movement was not clearly observed. Please retry.",
                "framesAnalyzed": stats["framesAnalyzed"],
            }

        liveness_conf = round(
            min(0.98, max(0.75, stats["meanConfidence"] * 0.95)), 2
        )
        return {
            "status": "passed",
            "confidence": liveness_conf,
            "challengeCompleted": True,
            "reason": "Liveness and challenge response checks passed.",
            "framesAnalyzed": stats["framesAnalyzed"],
        }
