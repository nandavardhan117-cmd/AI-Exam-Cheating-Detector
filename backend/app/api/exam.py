"""Exam management API endpoints."""

from fastapi import APIRouter, HTTPException, status, Depends
from app.schemas.schemas import ExamStartRequest, ExamEndRequest
from app.services.exam_service import (
    start_exam, end_exam, get_student_exams, get_active_exam
)
from app.middleware.auth import get_current_user, require_student

router = APIRouter()


@router.post("/start", status_code=status.HTTP_201_CREATED)
async def start_exam_endpoint(
    body: ExamStartRequest,
    current_user: dict = Depends(require_student),
):
    """Start a new exam session for the authenticated student."""
    exam = await start_exam(
        student_id=current_user["id"],
        student_name=current_user["name"],
        exam_title=body.exam_title,
        duration_minutes=body.duration_minutes,
    )
    return {"exam": exam, "message": "Exam started successfully"}


@router.post("/end")
async def end_exam_endpoint(
    body: ExamEndRequest,
    current_user: dict = Depends(require_student),
):
    """End an active exam session."""
    try:
        result = await end_exam(
            exam_id=body.exam_id,
            student_id=current_user["id"],
            reason=body.reason,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/my-exams")
async def get_my_exams(current_user: dict = Depends(get_current_user)):
    """Get exam history for the current student."""
    exams = await get_student_exams(current_user["id"])
    return {"exams": exams, "total": len(exams)}


@router.get("/active")
async def get_active_exam_endpoint(current_user: dict = Depends(require_student)):
    """Get the currently active exam for the student, if any."""
    exam = await get_active_exam(current_user["id"])
    return {"exam": exam}
