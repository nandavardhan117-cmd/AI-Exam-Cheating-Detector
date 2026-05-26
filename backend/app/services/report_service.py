"""Report generation service."""

from bson import ObjectId
from app.database.mongodb import get_database
from app.models.models import report_document, serialize_doc
from app.utils.logger import setup_logger
from typing import Optional, List

logger = setup_logger(__name__)


async def generate_report(exam_id: str, student_id: str) -> Optional[dict]:
    """Generate a comprehensive exam report with AI summary."""
    db = get_database()

    # Check if report already exists
    existing = await db.reports.find_one({"exam_id": exam_id})
    if existing:
        return serialize_doc(existing)

    # Fetch exam data
    exam = await db.exams.find_one({"_id": ObjectId(exam_id)})
    if not exam:
        return None

    # Fetch student
    student = await db.users.find_one({"_id": ObjectId(student_id)})
    student_name = student["name"] if student else "Unknown"

    # Fetch violations
    violations_cursor = db.violations.find({"exam_id": exam_id}).sort("timestamp", 1)
    violations = await violations_cursor.to_list(1000)
    serialized_violations = [serialize_doc(v) for v in violations]

    # Build timeline
    timeline = []
    for v in serialized_violations:
        timeline.append({
            "timestamp": v.get("timestamp"),
            "event": v.get("violation_type"),
            "score_added": v.get("score_added"),
            "confidence": v.get("confidence"),
        })

    # Generate AI summary
    final_score = exam.get("cheating_score", 0.0)
    ai_summary = _generate_ai_summary(
        student_name,
        exam.get("title", ""),
        final_score,
        serialized_violations,
    )

    # Create report
    doc = report_document(
        exam_id=exam_id,
        student_id=student_id,
        student_name=student_name,
        exam_title=exam.get("title", "Unknown Exam"),
        final_score=final_score,
        violations=serialized_violations,
        timeline=timeline,
        ai_summary=ai_summary,
    )

    result = await db.reports.insert_one(doc)
    doc["_id"] = result.inserted_id

    logger.info(f"Report generated for exam {exam_id}, score: {final_score}")
    return serialize_doc(doc)


def _generate_ai_summary(
    student_name: str,
    exam_title: str,
    final_score: float,
    violations: List[dict],
) -> str:
    """Generate a human-readable AI summary of the exam session."""
    violation_counts = {}
    for v in violations:
        vtype = v.get("violation_type", "unknown")
        violation_counts[vtype] = violation_counts.get(vtype, 0) + 1

    verdict = "clean" if final_score < 40 else ("suspicious" if final_score < 70 else "cheating")

    summary_parts = [
        f"ProctorAI Analysis Report for {student_name} — {exam_title}",
        f"\nOverall Cheating Score: {final_score:.1f}/100",
        f"Verdict: {verdict.upper()}",
        f"\nTotal Violations Detected: {len(violations)}",
    ]

    if violation_counts:
        summary_parts.append("\nViolation Breakdown:")
        for vtype, count in sorted(violation_counts.items(), key=lambda x: -x[1]):
            summary_parts.append(f"  • {vtype.replace('_', ' ').title()}: {count} occurrences")

    if verdict == "clean":
        summary_parts.append(
            "\nConclusion: The student's behavior during the exam was within acceptable parameters. "
            "No significant cheating indicators were detected. Minor violations may have been recorded "
            "but do not warrant concern."
        )
    elif verdict == "suspicious":
        summary_parts.append(
            "\nConclusion: The AI system detected several suspicious behaviors during the exam. "
            "These may require manual review by the exam administrator. The student should be "
            "notified and may need to re-take the exam."
        )
    else:
        summary_parts.append(
            "\nConclusion: The AI system has flagged this exam session for significant cheating "
            "indicators. Multiple high-confidence violations were detected. Immediate administrative "
            "review is strongly recommended. This exam result may be invalidated pending review."
        )

    return "\n".join(summary_parts)


async def get_report(exam_id: str) -> Optional[dict]:
    """Retrieve a report by exam ID."""
    db = get_database()
    report = await db.reports.find_one({"exam_id": exam_id})
    return serialize_doc(report) if report else None


async def get_student_reports(student_id: str) -> List[dict]:
    """Get all reports for a student."""
    db = get_database()
    reports = await db.reports.find(
        {"student_id": student_id}
    ).sort("created_at", -1).limit(20).to_list(20)
    return [serialize_doc(r) for r in reports]
