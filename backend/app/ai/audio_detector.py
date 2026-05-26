"""
Audio Detection Module.
Detects: talking, loud noises, multiple voices using volume threshold analysis.
Audio data comes as level (0.0 - 1.0) from frontend WebSocket.
"""

from typing import Dict, Any, List, Tuple
from collections import deque
from app.utils.logger import setup_logger

logger = setup_logger(__name__)

# Audio thresholds
TALKING_THRESHOLD = 0.25      # Volume level that indicates talking
LOUD_THRESHOLD = 0.75         # Very loud noise threshold
SUSTAINED_FRAMES = 3          # Consecutive frames to confirm talking


class AudioDetector:
    """Analyze audio levels to detect talking and suspicious sounds."""

    def __init__(self):
        self.level_history: deque = deque(maxlen=30)
        self.talking_count = 0
        logger.info("AudioDetector initialized")

    def analyze(self, audio_level: float) -> Dict[str, Any]:
        """
        Analyze audio level to detect talking.

        Args:
            audio_level: Float 0.0 to 1.0 representing mic volume

        Returns:
            dict with talking_detected, loud_noise, sustained_talking
        """
        audio_level = float(max(0.0, min(1.0, audio_level)))
        self.level_history.append(audio_level)

        talking = audio_level > TALKING_THRESHOLD
        loud = audio_level > LOUD_THRESHOLD

        # Check for sustained talking (multiple consecutive frames above threshold)
        recent = list(self.level_history)[-SUSTAINED_FRAMES:]
        sustained_talking = all(l > TALKING_THRESHOLD for l in recent) if len(recent) >= SUSTAINED_FRAMES else False

        # Update talking counter
        if sustained_talking:
            self.talking_count += 1
        else:
            self.talking_count = max(0, self.talking_count - 1)

        # Average level over recent window
        avg_level = sum(self.level_history) / len(self.level_history) if self.level_history else 0.0

        return {
            "audio_level": audio_level,
            "talking_detected": sustained_talking,
            "loud_noise": loud,
            "avg_level": round(avg_level, 3),
            "sustained_talking": sustained_talking,
        }

    def get_violations(self, analysis: Dict[str, Any]) -> List[Tuple[str, float]]:
        """Return violations from audio analysis."""
        violations = []
        if analysis.get("talking_detected"):
            confidence = min(0.5 + (analysis["audio_level"] * 0.5), 0.95)
            violations.append(("talking_detected", confidence))
        return violations


# Singleton
_audio_detector: AudioDetector = None


def get_audio_detector() -> AudioDetector:
    global _audio_detector
    if _audio_detector is None:
        _audio_detector = AudioDetector()
    return _audio_detector
