"""
Emotion Detection Module using DeepFace.
Detects: suspicious emotions (fear, disgust, surprise) that may indicate cheating.
Falls back gracefully if DeepFace/TensorFlow is unavailable.
"""

import cv2
import numpy as np
from typing import Dict, Any, List, Tuple, Optional
from app.utils.logger import setup_logger

logger = setup_logger(__name__)

# Emotions considered suspicious during exams
SUSPICIOUS_EMOTIONS = {"fear", "disgust", "surprise"}
NEUTRAL_EMOTIONS = {"neutral", "happy", "sad", "angry", "contempt"}
SUSPICIOUS_CONFIDENCE_THRESHOLD = 0.5


class EmotionDetector:
    """DeepFace-based emotion detector with graceful degradation."""

    def __init__(self):
        self._available = False
        self._init_deepface()

    def _init_deepface(self):
        """Try to import DeepFace, mark as unavailable if missing."""
        try:
            from deepface import DeepFace
            self._DeepFace = DeepFace
            self._available = True
            logger.info("✅ EmotionDetector using DeepFace")
        except Exception as e:
            logger.warning(f"DeepFace unavailable ({e}). Emotion detection disabled.")
            self._available = False

    def analyze(self, frame: np.ndarray) -> Dict[str, Any]:
        """
        Analyze emotions in a frame.
        Returns dominant_emotion, is_suspicious, confidence, all_emotions dict.
        """
        if not self._available or frame is None:
            return self._default_result()

        try:
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            result = self._DeepFace.analyze(
                rgb,
                actions=["emotion"],
                enforce_detection=False,
                silent=True,
            )
            if isinstance(result, list):
                result = result[0]

            emotions: Dict[str, float] = result.get("emotion", {})
            dominant = result.get("dominant_emotion", "neutral").lower()

            # Normalize confidence
            dominant_confidence = emotions.get(dominant, 0.0) / 100.0
            is_suspicious = dominant in SUSPICIOUS_EMOTIONS and dominant_confidence >= SUSPICIOUS_CONFIDENCE_THRESHOLD

            return {
                "dominant_emotion": dominant,
                "is_suspicious": is_suspicious,
                "confidence": round(dominant_confidence, 3),
                "all_emotions": {k: round(v / 100, 3) for k, v in emotions.items()},
            }

        except Exception as e:
            logger.debug(f"Emotion analysis error: {e}")
            return self._default_result()

    def _default_result(self) -> Dict[str, Any]:
        return {
            "dominant_emotion": "neutral",
            "is_suspicious": False,
            "confidence": 0.0,
            "all_emotions": {},
        }

    def get_violations(self, analysis: Dict[str, Any]) -> List[Tuple[str, float]]:
        """Return violations from emotion analysis."""
        violations = []
        if analysis.get("is_suspicious") and analysis.get("confidence", 0) >= SUSPICIOUS_CONFIDENCE_THRESHOLD:
            violations.append(("suspicious_emotion", analysis["confidence"]))
        return violations


# Singleton
_emotion_detector: Optional[EmotionDetector] = None


def get_emotion_detector() -> EmotionDetector:
    global _emotion_detector
    if _emotion_detector is None:
        _emotion_detector = EmotionDetector()
    return _emotion_detector
