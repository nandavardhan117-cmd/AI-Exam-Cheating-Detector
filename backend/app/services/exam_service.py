"""Exam management service."""

from bson import ObjectId
from datetime import datetime, timezone
from app.database.mongodb import get_database
from app.models.models import exam_document, serialize_doc, utcnow
from app.utils.logger import setup_logger
from typing import List, Optional

logger = setup_logger(__name__)


async def start_exam(student_id: str, student_name: str, exam_title: str, duration_minutes: int) -> dict:
    """Start a new exam session for a student."""
    db = get_database()

    # Check for already active exam
    active = await db.exams.find_one({"student_id": student_id, "status": "active"})
    if active:
        # Auto-end the previous exam
        await db.exams.update_one(
            {"_id": active["_id"]},
            {"$set": {"status": "completed", "ended_at": utcnow()}}
        )

    doc = exam_document(student_id, student_name, exam_title, duration_minutes)
    result = await db.exams.insert_one(doc)
    doc["_id"] = result.inserted_id

    # Update user's exam count
    await db.users.update_one(
        {"_id": ObjectId(student_id)},
        {"$inc": {"total_exams": 1}}
    )

    logger.info(f"Exam started: {exam_title} for student {student_id}")
    return serialize_doc(doc)


async def end_exam(exam_id: str, student_id: str, reason: str = "completed") -> dict:
    """End an exam session and generate report."""
    db = get_database()

    exam = await db.exams.find_one({"_id": ObjectId(exam_id), "student_id": student_id})
    if not exam:
        raise ValueError("Exam not found")

    if exam["status"] != "active":
        raise ValueError("Exam is not active")

    # Determine final status
    final_score = exam.get("cheating_score", 0.0)
    final_status = "flagged" if final_score >= 70 else "completed"

    await db.exams.update_one(
        {"_id": ObjectId(exam_id)},
        {"$set": {
            "status": final_status,
            "ended_at": utcnow(),
            "end_reason": reason,
        }}
    )

    if final_score >= 70:
        await db.users.update_one(
            {"_id": ObjectId(student_id)},
            {"$inc": {"flagged_exams": 1}}
        )

    # Generate report
    from app.services.report_service import generate_report
    report = await generate_report(exam_id, student_id)

    logger.info(f"Exam ended: {exam_id}, reason: {reason}, score: {final_score}")
    return {"exam": serialize_doc(exam), "report": report}


async def get_student_exams(student_id: str) -> List[dict]:
    """Get all exams for a student."""
    db = get_database()
    exams = await db.exams.find(
        {"student_id": student_id}
    ).sort("created_at", -1).limit(50).to_list(50)
    return [serialize_doc(e) for e in exams]


async def get_active_exam(student_id: str) -> Optional[dict]:
    """Get active exam for a student if any."""
    db = get_database()
    exam = await db.exams.find_one({"student_id": student_id, "status": "active"})
    return serialize_doc(exam) if exam else None


async def update_exam_score(exam_id: str, new_score: float, increment_violations: bool = True):
    """Update the cheating score for an exam."""
    db = get_database()
    update = {"$set": {"cheating_score": new_score}}
    if increment_violations:
        update["$inc"] = {"violations_count": 1}

    await db.exams.update_one({"_id": ObjectId(exam_id)}, update)


async def get_all_active_exams() -> List[dict]:
    """Get all currently active exams (admin use)."""
    db = get_database()
    exams = await db.exams.find({"status": "active"}).sort("started_at", -1).to_list(100)
    return [serialize_doc(e) for e in exams]
