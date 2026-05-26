"""Students API endpoints (admin monitoring)."""

from fastapi import APIRouter, HTTPException, Depends, Query
from app.middleware.auth import require_admin, get_current_user
from app.services.exam_service import get_all_active_exams
from app.ai.cheating_scorer import _scorers
from app.database.mongodb import get_database
from app.models.models import serialize_doc

router = APIRouter()


@router.get("/live")
async def get_live_students(current_user: dict = Depends(require_admin)):
    """Get all currently active exam sessions with live scores (admin)."""
    active_exams = await get_all_active_exams()
    live_students = []

    for exam in active_exams:
        scorer = _scorers.get(exam["id"])
        current_score = scorer.get_current_score() if scorer else exam.get("cheating_score", 0.0)

        live_students.append({
            "student_id": exam["student_id"],
            "student_name": exam["student_name"],
            "exam_id": exam["id"],
            "exam_title": exam["title"],
            "cheating_score": current_score,
            "violations_count": exam.get("violations_count", 0),
            "started_at": exam.get("started_at"),
            "duration_minutes": exam.get("duration_minutes"),
            "is_connected": exam["id"] in _scorers,
        })

    return {"students": live_students, "count": len(live_students)}


@router.get("/")
async def get_all_students(
    skip: int = 0,
    limit: int = 20,
    search: str = Query(default=""),
    current_user: dict = Depends(require_admin),
):
    """Get all students with search/filter (admin)."""
    db = get_database()

    query = {"role": "student"}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
        ]

    students = await db.users.find(query).skip(skip).limit(limit).to_list(limit)
    total = await db.users.count_documents(query)

    result = []
    for s in students:
        s_data = serialize_doc(s)
        s_data.pop("password_hash", None)
        result.append(s_data)

    return {"students": result, "total": total}


@router.get("/{student_id}")
async def get_student_detail(
    student_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get detailed information about a student (admin or self)."""
    from bson import ObjectId
    if current_user["role"] == "student" and current_user["id"] != student_id:
        raise HTTPException(status_code=403, detail="Access denied")

    db = get_database()
    student = await db.users.find_one({"_id": ObjectId(student_id)})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    s_data = serialize_doc(student)
    s_data.pop("password_hash", None)

    # Get exam stats
    exam_count = await db.exams.count_documents({"student_id": student_id})
    flagged_count = await db.exams.count_documents({"student_id": student_id, "status": "flagged"})

    s_data["exam_count"] = exam_count
    s_data["flagged_count"] = flagged_count

    return s_data
