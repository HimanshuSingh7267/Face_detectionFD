"""Liveness challenge definitions and validation."""

CHALLENGES = {
    "center_steady": {
        "type": "center_steady",
        "instruction": "Look directly at the camera and hold steady",
    },
    "turn_left": {
        "type": "turn_left",
        "instruction": "Slowly turn your head slightly to the left",
    },
    "turn_right": {
        "type": "turn_right",
        "instruction": "Slowly turn your head slightly to the right",
    },
}


def is_valid_challenge(challenge_type: str) -> bool:
    """Return True if challenge_type is supported."""
    return challenge_type in CHALLENGES
