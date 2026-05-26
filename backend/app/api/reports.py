"""Reports API endpoints."""

from fastapi import APIRouter, HTTPException, Depends
from app.middleware.auth import get_current_user, require_admin
from app.services.report_service import get_report, get_student_reports
from app.database.mongodb import get_database
from app.models.models import serialize_doc

router = APIRouter()


@router.get("/{exam_id}")
async def get_exam_report(
    exam_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific exam report. Students can only see their own reports."""
    report = await get_report(exam_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    # Access control: students only see their own reports
    if current_user["role"] == "student" and report["student_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")

    return report


@router.get("/student/{student_id}")
async def get_reports_for_student(
    student_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get all reports for a student."""
    if current_user["role"] == "student" and current_user["id"] != student_id:
        raise HTTPException(status_code=403, detail="Access denied")

    reports = await get_student_reports(student_id)
    return {"reports": reports, "total": len(reports)}


@router.get("/")
async def get_all_reports(
    skip: int = 0,
    limit: int = 20,
    current_user: dict = Depends(require_admin),
):
    """Get all reports (admin only)."""
    db = get_database()
    reports = await db.reports.find().sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    total = await db.reports.count_documents({})
    return {
        "reports": [serialize_doc(r) for r in reports],
        "total": total,
        "skip": skip,
        "limit": limit,
    }
