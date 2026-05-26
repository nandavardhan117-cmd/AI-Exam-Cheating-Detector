"""Analytics API endpoints for admin dashboard."""

from fastapi import APIRouter, Depends
from app.middleware.auth import require_admin
from app.database.mongodb import get_database
from datetime import datetime, timezone, timedelta

router = APIRouter()


@router.get("/")
async def get_analytics(current_user: dict = Depends(require_admin)):
    """Get comprehensive analytics data for admin dashboard."""
    db = get_database()

    # Basic counts
    total_students = await db.users.count_documents({"role": "student"})
    total_exams = await db.exams.count_documents({})
    flagged_exams = await db.exams.count_documents({"status": "flagged"})
    active_exams = await db.exams.count_documents({"status": "active"})

    # Average cheating score
    pipeline = [
        {"$match": {"status": {"$in": ["completed", "flagged"]}}},
        {"$group": {"_id": None, "avg_score": {"$avg": "$cheating_score"}}},
    ]
    avg_result = await db.exams.aggregate(pipeline).to_list(1)
    avg_cheating_score = round(avg_result[0]["avg_score"], 1) if avg_result else 0.0

    # Violations by type
    viol_pipeline = [
        {"$group": {"_id": "$violation_type", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    violations_cursor = await db.violations.aggregate(viol_pipeline).to_list(20)
    violations_by_type = {v["_id"]: v["count"] for v in violations_cursor}

    # Exams over last 7 days
    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=7)
    time_pipeline = [
        {"$match": {"created_at": {"$gte": seven_days_ago}}},
        {
            "$group": {
                "_id": {
                    "$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}
                },
                "count": {"$sum": 1},
                "flagged": {
                    "$sum": {"$cond": [{"$eq": ["$status", "flagged"]}, 1, 0]}
                },
            }
        },
        {"$sort": {"_id": 1}},
    ]
    exams_over_time = await db.exams.aggregate(time_pipeline).to_list(7)

    # Top violations
    top_violations = [
        {"type": k, "count": v}
        for k, v in sorted(violations_by_type.items(), key=lambda x: -x[1])[:5]
    ]

    # Recent flagged students
    recent_flagged = await db.reports.find(
        {"verdict": {"$in": ["cheating", "suspicious"]}}
    ).sort("created_at", -1).limit(5).to_list(5)

    flagged_data = []
    for r in recent_flagged:
        flagged_data.append({
            "student_name": r.get("student_name"),
            "exam_title": r.get("exam_title"),
            "final_score": r.get("final_score"),
            "verdict": r.get("verdict"),
        })

    return {
        "summary": {
            "total_students": total_students,
            "total_exams": total_exams,
            "flagged_exams": flagged_exams,
            "active_exams": active_exams,
            "avg_cheating_score": avg_cheating_score,
            "clean_rate": round(
                ((total_exams - flagged_exams) / total_exams * 100) if total_exams else 100, 1
            ),
        },
        "violations_by_type": violations_by_type,
        "exams_over_time": exams_over_time,
        "top_violations": top_violations,
        "recent_flagged": flagged_data,
    }
