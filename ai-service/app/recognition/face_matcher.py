"""Face embedding similarity calculation and identity matching utilities."""
from typing import Iterable, Optional
import numpy as np
from app.core.config import recognition_config


def _to_unit_vector(vec: Iterable[float]) -> np.ndarray:
    arr = np.asarray(list(vec), dtype=np.float32)
    if arr.ndim != 1 or arr.size == 0:
        raise ValueError("Embedding must be a non-empty 1D numeric vector.")
    norm = float(np.linalg.norm(arr))
    if norm == 0.0:
        raise ValueError("Embedding vector cannot have zero norm.")
    return arr / norm


def cosine_similarity(emb1: Iterable[float], emb2: Iterable[float]) -> float:
    """Compute cosine similarity in [-1.0, 1.0] between two embeddings."""
    u1 = _to_unit_vector(emb1)
    u2 = _to_unit_vector(emb2)
    if u1.shape != u2.shape:
        raise ValueError(
            f"Embedding dimensions must match ({u1.size} vs {u2.size})."
        )
    score = float(np.dot(u1, u2))
    return max(-1.0, min(1.0, score))


def euclidean_distance(emb1: Iterable[float], emb2: Iterable[float]) -> float:
    """Compute Euclidean (L2) distance between two unit-normalized embeddings."""
    u1 = _to_unit_vector(emb1)
    u2 = _to_unit_vector(emb2)
    if u1.shape != u2.shape:
        raise ValueError(
            f"Embedding dimensions must match ({u1.size} vs {u2.size})."
        )
    return float(np.linalg.norm(u1 - u2))


def compare_embeddings(
    emb1: Iterable[float],
    emb2: Iterable[float],
    threshold: Optional[float] = None,
) -> dict:
    """Compare two face embeddings and determine whether they likely match."""
    thresh = (
        recognition_config.similarity_threshold
        if threshold is None
        else float(threshold)
    )
    if not 0.0 <= thresh <= 1.0:
        raise ValueError("Similarity threshold must be between 0.0 and 1.0.")

    sim = cosine_similarity(emb1, emb2)
    dist = euclidean_distance(emb1, emb2)
    is_match = sim >= thresh

    if sim >= max(thresh + 0.15, 0.65):
        confidence_label = "high"
    elif is_match:
        confidence_label = "medium"
    else:
        confidence_label = "low"

    return {
        "isMatch": bool(is_match),
        "similarity": round(sim, 4),
        "distance": round(dist, 4),
        "threshold": round(thresh, 4),
        "confidenceLabel": confidence_label,
    }


def find_best_match(
    query_embedding: Iterable[float],
    candidates: list[dict],
    threshold: Optional[float] = None,
) -> Optional[dict]:
    """Find the highest-similarity candidate exceeding the match threshold."""
    best: Optional[dict] = None
    for candidate in candidates:
        res = compare_embeddings(
            query_embedding, candidate["embedding"], threshold=threshold
        )
        if res["isMatch"] and (best is None or res["similarity"] > best["similarity"]):
            best = {**candidate, **res}
    return best
