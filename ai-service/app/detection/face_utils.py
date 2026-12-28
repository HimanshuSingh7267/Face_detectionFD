"""Utilities for face bounding-box extraction, clamping, and annotation."""
from typing import Iterable, Optional
import cv2
import numpy as np
from app.schemas.detection_schema import DetectedFace


def clamp_bbox(
    x: int,
    y: int,
    width: int,
    height: int,
    image_width: int,
    image_height: int,
) -> tuple[int, int, int, int]:
    """Clamp bounding box coordinates so they remain strictly inside image boundaries."""
    if image_width <= 0 or image_height <= 0:
        raise ValueError("image_width and image_height must be positive integers.")

    clamped_x = max(0, min(int(x), image_width - 1))
    clamped_y = max(0, min(int(y), image_height - 1))
    max_w = image_width - clamped_x
    max_h = image_height - clamped_y
    clamped_w = max(0, min(int(width), max_w))
    clamped_h = max(0, min(int(height), max_h))
    return clamped_x, clamped_y, clamped_w, clamped_h


def relative_to_pixel_bbox(
    xmin: float,
    ymin: float,
    rel_width: float,
    rel_height: float,
    image_width: int,
    image_height: int,
) -> tuple[int, int, int, int]:
    """Convert normalized [0, 1] bounding-box coordinates to clamped pixel coordinates."""
    px = round(xmin * image_width)
    py = round(ymin * image_height)
    pw = round(rel_width * image_width)
    ph = round(rel_height * image_height)
    return clamp_bbox(px, py, pw, ph, image_width, image_height)


def extract_faces_from_detections(
    detections: Iterable,
    image_width: int,
    image_height: int,
    scale_x: float = 1.0,
    scale_y: float = 1.0,
) -> list[DetectedFace]:
    """Extract and clamp pixel-based DetectedFace items from MediaPipe detections."""
    faces: list[DetectedFace] = []
    for detection in detections or []:
        bbox = getattr(detection, "bounding_box", None)
        if bbox is None:
            continue

        categories = getattr(detection, "categories", None) or []
        confidence = float(categories[0].score) if categories else 0.0
        confidence = round(max(0.0, min(1.0, confidence)), 2)

        raw_x = round(bbox.origin_x * scale_x)
        raw_y = round(bbox.origin_y * scale_y)
        raw_w = round(bbox.width * scale_x)
        raw_h = round(bbox.height * scale_y)

        x, y, w, h = clamp_bbox(raw_x, raw_y, raw_w, raw_h, image_width, image_height)
        if w <= 0 or h <= 0:
            continue

        faces.append(
            DetectedFace(
                x=x,
                y=y,
                width=w,
                height=h,
                confidence=confidence,
            )
        )

    return faces


def draw_face_annotations(
    image: np.ndarray,
    faces: list[DetectedFace],
    fps: Optional[float] = None,
    copy: bool = True,
) -> np.ndarray:
    """Draw bounding boxes, confidence percentages, face count, and optional FPS."""
    if image is None or image.size == 0:
        raise ValueError("Cannot annotate an empty image.")

    canvas = image.copy() if copy else image
    box_color = (56, 189, 248)  # Sky-400 in BGR
    text_bg = (15, 23, 42)      # Slate-900 in BGR
    text_fg = (248, 250, 252)   # Slate-50 in BGR

    for face in faces:
        x1, y1 = face.x, face.y
        x2, y2 = face.x + face.width, face.y + face.height
        cv2.rectangle(canvas, (x1, y1), (x2, y2), box_color, 2)

        label = f"{round(face.confidence * 100)}%"
        (tw, th), baseline = cv2.getTextSize(
            label, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 2
        )
        label_y = max(y1 - 6, th + 6)
        cv2.rectangle(
            canvas,
            (x1, label_y - th - 6),
            (x1 + tw + 8, label_y + baseline - 2),
            box_color,
            -1,
        )
        cv2.putText(
            canvas,
            label,
            (x1 + 4, label_y - 4),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            text_bg,
            2,
            cv2.LINE_AA,
        )

    header = f"Faces: {len(faces)}"
    if fps is not None:
        header = f"{header} | FPS: {fps:.1f}"

    (hw, hh), h_baseline = cv2.getTextSize(
        header, cv2.FONT_HERSHEY_SIMPLEX, 0.65, 2
    )
    cv2.rectangle(canvas, (10, 10), (22 + hw, 22 + hh + h_baseline), text_bg, -1)
    cv2.putText(
        canvas,
        header,
        (16, 18 + hh),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.65,
        text_fg,
        2,
        cv2.LINE_AA,
    )

    return canvas
