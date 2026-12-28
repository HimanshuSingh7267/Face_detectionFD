"""Face cropping and alignment utilities for 112x112 ArcFace input."""
from typing import Optional
import cv2
import numpy as np
from app.schemas.detection_schema import DetectedFace

# Standard ArcFace 112x112 reference eye coordinates (right eye, left eye)
_ARCFACE_EYE_REF = np.array(
    [
        [38.2946, 51.6963],
        [73.5318, 51.5014],
    ],
    dtype=np.float32,
)


def align_and_crop_face(
    bgr_image: np.ndarray,
    face: DetectedFace,
    eye_points: Optional[tuple[tuple[float, float], tuple[float, float]]] = None,
    output_size: tuple[int, int] = (112, 112),
) -> np.ndarray:
    """Crop and align a detected face to an RGB (112, 112, 3) ndarray."""
    if bgr_image is None or bgr_image.size == 0:
        raise ValueError("Cannot crop face from an empty image.")

    img_h, img_w = bgr_image.shape[:2]

    if eye_points is not None:
        src_pts = np.array(eye_points, dtype=np.float32)
        matrix, _ = cv2.estimateAffinePartial2D(src_pts, _ARCFACE_EYE_REF)
        if matrix is not None:
            aligned_bgr = cv2.warpAffine(
                bgr_image,
                matrix,
                output_size,
                flags=cv2.INTER_LINEAR,
                borderMode=cv2.BORDER_REFLECT_101,
            )
            return cv2.cvtColor(aligned_bgr, cv2.COLOR_BGR2RGB)

    # Fallback: padded bounding-box crop
    pad_x = int(round(face.width * 0.08))
    pad_y = int(round(face.height * 0.08))
    x1 = max(0, face.x - pad_x)
    y1 = max(0, face.y - pad_y)
    x2 = min(img_w, face.x + face.width + pad_x)
    y2 = min(img_h, face.y + face.height + pad_y)

    if x2 <= x1 or y2 <= y1:
        raise ValueError("Invalid face bounding box for cropping.")

    crop_bgr = bgr_image[y1:y2, x1:x2]
    resized_bgr = cv2.resize(crop_bgr, output_size, interpolation=cv2.INTER_LINEAR)
    return cv2.cvtColor(resized_bgr, cv2.COLOR_BGR2RGB)
