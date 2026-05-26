"""
Cheating Score System — Weighted scoring with decay.
Aggregates all AI detection results into a final cheating score.
"""

import time
from typing import Dict, Any, List, Tuple
from app.utils.logger import setup_logger

logger = setup_logger(__name__)

# Violation weights (score added per detection)
VIOLATION_WEIGHTS = {
    "looking_away": 5,
    "multiple_faces": 20,
    "phone_detected": 25,
    "no_face": 10,
    "tab_switch": 15,
    "fullscreen_exit": 15,
    "talking_detected": 10,
    "suspicious_emotion": 8,
    "head_turned": 7,
}

# Score decay per second when no violations
DECAY_RATE = 1.0
MAX_SCORE = 100.0
AUTO_SUBMIT_THRESHOLD = 85.0

# Warning messages per violation type
WARNING_MESSAGES = {
    "looking_away": "⚠️ Please keep your eyes on the screen",
    "multiple_faces": "🚨 Multiple faces detected! Only the exam taker should be visible",
    "phone_detected": "🚨 Phone detected! Please put away your phone immediately",
    "no_face": "⚠️ No face detected. Please ensure your face is visible to the camera",
    "tab_switch": "⚠️ Tab switching detected. Please stay on the exam tab",
    "fullscreen_exit": "⚠️ Fullscreen mode exited. Please return to fullscreen",
    "talking_detected": "⚠️ Talking detected. Please remain silent during the exam",
    "suspicious_emotion": "⚠️ Suspicious behavior detected",
    "head_turned": "⚠️ Please face the camera directly",
}


class CheatingScorer:
    """
    Maintains the cheating score for a single exam session.
    Applies weighted scoring with time-based decay.
    """

    def __init__(self, exam_id: str, student_id: str):
        self.exam_id = exam_id
        self.student_id = student_id
        self.score: float = 0.0
        self.last_update_time: float = time.time()
        self.violations_log: List[Dict[str, Any]] = []
        self.total_violations: int = 0
        logger.info(f"CheatingScorer created for exam {exam_id}")

    def apply_decay(self) -> float:
        """Apply time-based score decay."""
        now = time.time()
        elapsed = now - self.last_update_time
        decay = elapsed * DECAY_RATE
        self.score = max(0.0, self.score - decay)
        self.last_update_time = now
        return self.score

    def add_violations(self, violations: List[Tuple[str, float]]) -> Dict[str, Any]:
        """
        Process a list of violations and update the score.

        Args:
            violations: List of (violation_type, confidence) tuples

        Returns:
            dict with new_score, violations_added, warnings, should_auto_submit
        """
        # Apply decay first
        self.apply_decay()

        score_added = 0.0
        warnings = []
        new_violations = []

        for vtype, confidence in violations:
            weight = VIOLATION_WEIGHTS.get(vtype, 5)
            # Scale by confidence
            score_delta = weight * confidence
            score_added += score_delta
            self.score = min(MAX_SCORE, self.score + score_delta)
            self.total_violations += 1

            violation = {
                "type": vtype,
                "confidence": confidence,
                "score_added": round(score_delta, 2),
                "timestamp": time.time(),
            }
            new_violations.append(violation)
            self.violations_log.append(violation)

            if vtype in WARNING_MESSAGES:
                warnings.append(WARNING_MESSAGES[vtype])

        should_auto_submit = self.score >= AUTO_SUBMIT_THRESHOLD

        return {
            "score": round(self.score, 2),
            "score_added": round(score_added, 2),
            "new_violations": new_violations,
            "warnings": warnings,
            "should_auto_submit": should_auto_submit,
            "total_violations": self.total_violations,
        }

    def get_current_score(self) -> float:
        """Get current score after applying decay."""
        self.apply_decay()
        return round(self.score, 2)

    def get_ai_confidence(self) -> float:
        """Calculate overall AI confidence score based on violations."""
        if not self.violations_log:
            return 1.0
        avg_confidence = sum(v["confidence"] for v in self.violations_log) / len(self.violations_log)
        return round(avg_confidence, 3)


# Per-exam scorer registry
_scorers: Dict[str, CheatingScorer] = {}


def get_scorer(exam_id: str, student_id: str = "") -> CheatingScorer:
    """Get or create a CheatingScorer for an exam session."""
    if exam_id not in _scorers:
        _scorers[exam_id] = CheatingScorer(exam_id, student_id)
    return _scorers[exam_id]


def remove_scorer(exam_id: str):
    """Remove a scorer when exam ends."""
    _scorers.pop(exam_id, None)


def process_frame_violations(
    exam_id: str,
    student_id: str,
    face_violations: List[Tuple[str, float]],
    eye_violations: List[Tuple[str, float]],
    head_violations: List[Tuple[str, float]],
    phone_violations: List[Tuple[str, float]],
    audio_violations: List[Tuple[str, float]],
    emotion_violations: List[Tuple[str, float]],
    browser_violations: List[Tuple[str, float]] = None,
) -> Dict[str, Any]:
    """
    Aggregate all violations and compute final cheating score.
    """
    all_violations = (
        face_violations
        + eye_violations
        + head_violations
        + phone_violations
        + audio_violations
        + emotion_violations
        + (browser_violations or [])
    )

    scorer = get_scorer(exam_id, student_id)
    result = scorer.add_violations(all_violations)
    result["ai_confidence"] = scorer.get_ai_confidence()

    return result
