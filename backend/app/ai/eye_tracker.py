"""
Eye Tracking Module using MediaPipe FaceMesh landmarks.
Detects: looking left/right, looking down, eyes off screen.
"""

import numpy as np
from typing import Dict, Any, List, Tuple, Optional
from app.utils.logger import setup_logger

logger = setup_logger(__name__)

# MediaPipe FaceMesh landmark indices for eyes
# Left eye
LEFT_EYE_OUTER = 33
LEFT_EYE_INNER = 133
LEFT_EYE_TOP = 159
LEFT_EYE_BOTTOM = 145
LEFT_IRIS_CENTER = 468

# Right eye
RIGHT_EYE_OUTER = 362
RIGHT_EYE_INNER = 263
RIGHT_EYE_TOP = 386
RIGHT_EYE_BOTTOM = 374
RIGHT_IRIS_CENTER = 473

# Gaze thresholds
HORIZONTAL_THRESHOLD = 0.35  # Ratio beyond which gaze is off-center
VERTICAL_THRESHOLD_DOWN = 0.65


class EyeTracker:
    """Track eye gaze direction using MediaPipe iris landmarks."""

    def __init__(self):
        self.gaze_history: List[str] = []
        self.max_history = 10
        logger.info("EyeTracker initialized")

    def _get_landmark(self, landmarks: List[dict], idx: int) -> Tuple[float, float, float]:
        """Get x,y,z for a landmark by index."""
        lm = landmarks[idx]
        return lm["x"], lm["y"], lm["z"]

    def _compute_gaze_ratio(self, landmarks: List[dict], eye_outer: int, eye_inner: int,
                            eye_top: int, eye_bottom: int, iris: int) -> Dict[str, float]:
        """Compute horizontal and vertical gaze ratio for one eye."""
        try:
            ox, oy, _ = self._get_landmark(landmarks, eye_outer)
            ix, iy, _ = self._get_landmark(landmarks, eye_inner)
            tx, ty, _ = self._get_landmark(landmarks, eye_top)
            bx, by, _ = self._get_landmark(landmarks, eye_bottom)
            px, py, _ = self._get_landmark(landmarks, iris)

            eye_width = abs(ox - ix)
            eye_height = abs(ty - by)

            if eye_width < 1e-6 or eye_height < 1e-6:
                return {"horizontal": 0.5, "vertical": 0.5}

            h_ratio = (px - min(ox, ix)) / eye_width
            v_ratio = (py - min(ty, by)) / eye_height

            return {
                "horizontal": float(np.clip(h_ratio, 0.0, 1.0)),
                "vertical": float(np.clip(v_ratio, 0.0, 1.0)),
            }
        except (IndexError, KeyError):
            return {"horizontal": 0.5, "vertical": 0.5}

    def analyze(self, landmarks: Optional[List[dict]]) -> Dict[str, Any]:
        """
        Analyze gaze direction from face landmarks.

        Returns:
            dict with gaze_direction, looking_away, h_ratio, v_ratio
        """
        if not landmarks or len(landmarks) < 478:
            return {
                "gaze_direction": "unknown",
                "looking_away": False,
                "looking_down": False,
                "h_ratio": 0.5,
                "v_ratio": 0.5,
            }

        left_gaze = self._compute_gaze_ratio(
            landmarks, LEFT_EYE_OUTER, LEFT_EYE_INNER,
            LEFT_EYE_TOP, LEFT_EYE_BOTTOM, LEFT_IRIS_CENTER
        )
        right_gaze = self._compute_gaze_ratio(
            landmarks, RIGHT_EYE_OUTER, RIGHT_EYE_INNER,
            RIGHT_EYE_TOP, RIGHT_EYE_BOTTOM, RIGHT_IRIS_CENTER
        )

        # Average both eyes
        h_ratio = (left_gaze["horizontal"] + right_gaze["horizontal"]) / 2
        v_ratio = (left_gaze["vertical"] + right_gaze["vertical"]) / 2

        # Determine direction
        looking_left = h_ratio < (1 - HORIZONTAL_THRESHOLD)
        looking_right = h_ratio > HORIZONTAL_THRESHOLD
        looking_down = v_ratio > VERTICAL_THRESHOLD_DOWN

        if looking_left:
            direction = "left"
        elif looking_right:
            direction = "right"
        elif looking_down:
            direction = "down"
        else:
            direction = "center"

        looking_away = direction in ("left", "right", "down")

        # Track gaze history for persistent violations
        self.gaze_history.append(direction)
        if len(self.gaze_history) > self.max_history:
            self.gaze_history.pop(0)

        return {
            "gaze_direction": direction,
            "looking_away": looking_away,
            "looking_down": looking_down,
            "h_ratio": round(h_ratio, 3),
            "v_ratio": round(v_ratio, 3),
        }

    def get_violations(self, analysis: Dict[str, Any]) -> List[Tuple[str, float]]:
        """Return violations from eye tracking analysis."""
        violations = []
        if analysis.get("looking_away"):
            # Check if sustained looking away (3+ recent frames)
            recent = self.gaze_history[-5:] if len(self.gaze_history) >= 5 else self.gaze_history
            off_center = sum(1 for d in recent if d != "center")
            confidence = min(0.5 + (off_center / 10), 0.95)
            if off_center >= 2:
                violations.append(("looking_away", confidence))
        return violations


# Singleton
_eye_tracker: EyeTracker = None


def get_eye_tracker() -> EyeTracker:
    global _eye_tracker
    if _eye_tracker is None:
        _eye_tracker = EyeTracker()
    return _eye_tracker
