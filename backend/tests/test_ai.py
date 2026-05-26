"""AI module unit tests."""

import pytest
import numpy as np
from app.ai.cheating_scorer import CheatingScorer, VIOLATION_WEIGHTS
from app.ai.audio_detector import AudioDetector


def test_cheating_scorer_initial_state():
    """Test scorer starts at zero."""
    scorer = CheatingScorer("test_exam", "student1")
    assert scorer.get_current_score() == 0.0
    assert scorer.total_violations == 0


def test_cheating_scorer_add_violation():
    """Test score increases correctly with violations."""
    scorer = CheatingScorer("test_exam2", "student2")
    result = scorer.add_violations([("phone_detected", 1.0)])
    expected = VIOLATION_WEIGHTS["phone_detected"] * 1.0
    assert result["score"] == pytest.approx(expected, abs=1.0)


def test_cheating_scorer_max_score():
    """Test score cannot exceed 100."""
    scorer = CheatingScorer("test_exam3", "student3")
    # Add many violations
    for _ in range(20):
        scorer.add_violations([("multiple_faces", 1.0), ("phone_detected", 1.0)])
    assert scorer.get_current_score() <= 100.0


def test_cheating_scorer_auto_submit_threshold():
    """Test auto-submit triggers at threshold."""
    scorer = CheatingScorer("test_exam4", "student4")
    # Force score above threshold
    scorer.score = 90.0
    result = scorer.add_violations([])
    assert result["should_auto_submit"] is True


def test_cheating_scorer_decay():
    """Test score decays over time."""
    import time
    scorer = CheatingScorer("test_exam5", "student5")
    scorer.score = 50.0
    scorer.last_update_time = time.time() - 10  # Simulate 10 seconds passed
    score = scorer.apply_decay()
    assert score < 50.0
    assert score == pytest.approx(40.0, abs=1.0)


def test_audio_detector_no_talking():
    """Test audio detector at low volume."""
    detector = AudioDetector()
    result = detector.analyze(0.05)
    assert result["talking_detected"] is False


def test_audio_detector_talking():
    """Test audio detector at high volume triggers talking."""
    detector = AudioDetector()
    # Feed 3 frames above threshold
    for _ in range(5):
        result = detector.analyze(0.8)
    assert result["talking_detected"] is True


def test_audio_violations():
    """Test audio violations are returned correctly."""
    detector = AudioDetector()
    for _ in range(5):
        analysis = detector.analyze(0.9)
    violations = detector.get_violations(analysis)
    assert len(violations) > 0
    assert violations[0][0] == "talking_detected"


def test_violation_weights_complete():
    """Test all violation types have weights defined."""
    expected_types = [
        "looking_away", "multiple_faces", "phone_detected", "no_face",
        "tab_switch", "fullscreen_exit", "talking_detected",
        "suspicious_emotion", "head_turned"
    ]
    for vtype in expected_types:
        assert vtype in VIOLATION_WEIGHTS, f"Missing weight for {vtype}"
        assert VIOLATION_WEIGHTS[vtype] > 0
