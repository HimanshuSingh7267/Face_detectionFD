"""Per-frame face quality, sharpness, and temporal consistency analysis."""
import cv2
import numpy as np
from app.detection.image_processor import ImageProcessor

MIN_FACE_SIZE_PX = 80
MIN_FACE_CONFIDENCE = 0.70
MIN_LAPLACIAN_VARIANCE = 25.0


def compute_sharpness(bgr_image: np.ndarray, face) -> float:
    """Compute Laplacian variance on the cropped face region."""
    crop = bgr_image[
        face.y : face.y + face.height,
        face.x : face.x + face.width,
    ]
    if crop.size == 0:
        return 0.0
    gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def analyze_frame_sequence(
    frames_bgr: list[np.ndarray],
    processor: ImageProcessor,
) -> dict:
    """Detect faces, validate quality, and measure temporal & spatial deltas."""
    if not frames_bgr:
        return {"ok": False, "status": "inconclusive", "reason": "No frames provided."}

    centers_x: list[float] = []
    centers_y: list[float] = []
    confidences: list[float] = []
    sharpness_scores: list[float] = []
    resized_grays: list[np.ndarray] = []

    for idx, frame in enumerate(frames_bgr):
        det, _ = processor.process_array(frame, annotate=False)
        if det.faceCount == 0:
            return {
                "ok": False,
                "status": "failed",
                "reason": f"No face detected in frame {idx + 1}.",
            }
        if det.faceCount > 1:
            return {
                "ok": False,
                "status": "failed",
                "reason": f"Multiple faces detected in frame {idx + 1}.",
            }

        face = det.faces[0]
        if face.width < MIN_FACE_SIZE_PX or face.height < MIN_FACE_SIZE_PX:
            return {
                "ok": False,
                "status": "inconclusive",
                "reason": "Face is too small or too far from the camera.",
            }
        if face.confidence < MIN_FACE_CONFIDENCE:
            return {
                "ok": False,
                "status": "inconclusive",
                "reason": "Face detection confidence is too low.",
            }

        sharpness = compute_sharpness(frame, face)
        if sharpness < MIN_LAPLACIAN_VARIANCE:
            return {
                "ok": False,
                "status": "inconclusive",
                "reason": "Image is too blurry for reliable liveness analysis.",
            }

        centers_x.append((face.x + face.width / 2.0) / det.imageWidth)
        centers_y.append((face.y + face.height / 2.0) / det.imageHeight)
        confidences.append(face.confidence)
        sharpness_scores.append(sharpness)

        small_gray = cv2.resize(
            cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY), (64, 64)
        ).astype(np.float32)
        resized_grays.append(small_gray)

    temporal_diffs = [
        float(np.mean(np.abs(resized_grays[i] - resized_grays[i - 1])))
        for i in range(1, len(resized_grays))
    ]
    mean_temporal_diff = float(np.mean(temporal_diffs)) if temporal_diffs else 0.0
    max_center_shift_x = max(centers_x) - min(centers_x)
    net_shift_x = centers_x[-1] - centers_x[0]

    return {
        "ok": True,
        "framesAnalyzed": len(frames_bgr),
        "meanConfidence": float(np.mean(confidences)),
        "meanSharpness": float(np.mean(sharpness_scores)),
        "meanTemporalDiff": mean_temporal_diff,
        "maxCenterShiftX": max_center_shift_x,
        "netShiftX": net_shift_x,
        "lastCenterX": centers_x[-1],
    }
