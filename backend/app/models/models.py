"""MongoDB document models with helper methods."""

from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from bson import ObjectId


def utcnow():
    """Return current UTC datetime."""
    return datetime.now(timezone.utc)


def user_document(
    name: str,
    email: str,
    password_hash: str,
    role: str = "student",
) -> dict:
    """Create a new user document."""
    return {
        "name": name,
        "email": email,
        "password_hash": password_hash,
        "role": role,
        "is_active": True,
        "created_at": utcnow(),
        "updated_at": utcnow(),
        "total_exams": 0,
        "flagged_exams": 0,
    }


def exam_document(
    student_id: str,
    student_name: str,
    exam_title: str,
    duration_minutes: int,
) -> dict:
    """Create a new exam document."""
    return {
        "student_id": student_id,
        "student_name": student_name,
        "title": exam_title,
        "duration_minutes": duration_minutes,
        "status": "active",
        "cheating_score": 0.0,
        "violations_count": 0,
        "started_at": utcnow(),
        "ended_at": None,
        "created_at": utcnow(),
    }


def violation_document(
    exam_id: str,
    student_id: str,
    violation_type: str,
    score_added: float,
    confidence: float,
    screenshot_base64: Optional[str] = None,
    metadata: Dict[str, Any] = None,
) -> dict:
    """Create a new violation document."""
    return {
        "exam_id": exam_id,
        "student_id": student_id,
        "violation_type": violation_type,
        "score_added": score_added,
        "confidence": confidence,
        "screenshot_base64": screenshot_base64,
        "metadata": metadata or {},
        "timestamp": utcnow(),
    }


def report_document(
    exam_id: str,
    student_id: str,
    student_name: str,
    exam_title: str,
    final_score: float,
    violations: List[dict],
    timeline: List[dict],
    ai_summary: str,
) -> dict:
    """Create a new report document."""
    # Determine verdict
    if final_score >= 70:
        verdict = "cheating"
        probability = min(final_score / 100, 0.99)
    elif final_score >= 40:
        verdict = "suspicious"
        probability = final_score / 100 * 0.85
    else:
        verdict = "clean"
        probability = final_score / 100 * 0.5

    return {
        "exam_id": exam_id,
        "student_id": student_id,
        "student_name": student_name,
        "exam_title": exam_title,
        "final_score": final_score,
        "cheating_probability": round(probability, 2),
        "verdict": verdict,
        "violations": violations,
        "timeline": timeline,
        "ai_summary": ai_summary,
        "created_at": utcnow(),
    }


def serialize_doc(doc: dict) -> dict:
    """Convert MongoDB document to JSON-serializable dict."""
    if doc is None:
        return None
    result = {}
    for key, value in doc.items():
        if key == "_id":
            result["id"] = str(value)
        elif isinstance(value, ObjectId):
            result[key] = str(value)
        elif isinstance(value, datetime):
            result[key] = value.isoformat()
        elif isinstance(value, list):
            result[key] = [
                serialize_doc(item) if isinstance(item, dict) else item
                for item in value
            ]
        else:
            result[key] = value
    return result
