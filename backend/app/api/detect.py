"""
AI Frame Detection API — processes webcam frames through all AI modules.
This is the core AI pipeline endpoint.
"""

import base64
import cv2
import numpy as np
from fastapi import APIRouter, HTTPException, status, Depends
from datetime import datetime, timezone
from app.schemas.schemas import FrameDetectionRequest, DetectionResult
from app.middleware.auth import require_student
from app.database.mongodb import get_database
from app.models.models import violation_document, utcnow
from app.ai.face_detector import get_face_detector
from app.ai.eye_tracker import get_eye_tracker
from app.ai.head_pose import get_head_pose_estimator
from app.ai.phone_detector import get_phone_detector
from app.ai.audio_detector import get_audio_detector
from app.ai.emotion_detector import get_emotion_detector
from app.ai.cheating_scorer import process_frame_violations, get_scorer
from app.services.exam_service import update_exam_score
from app.websocket.monitor import notify_violation
from app.utils.logger import setup_logger
from bson import ObjectId

logger = setup_logger(__name__)
router = APIRouter()


def decode_frame(frame_base64: str) -> np.ndarray:
    """Decode base64 image to OpenCV frame."""
    # Remove data URL prefix if present
    if "," in frame_base64:
        frame_base64 = frame_base64.split(",")[1]
    img_bytes = base64.b64decode(frame_base64)
    img_array = np.frombuffer(img_bytes, dtype=np.uint8)
    frame = cv2.imdecode(img_array, cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError("Could not decode image frame")
    return frame


@router.post("/frame", response_model=DetectionResult)
async def process_frame(
    body: FrameDetectionRequest,
    current_user: dict = Depends(require_student),
):
    """
    Process a webcam frame through the full AI detection pipeline.
    Returns detection results including cheating score and violations.
    """
    db = get_database()

    # Verify exam belongs to this student
    exam = await db.exams.find_one({
        "_id": ObjectId(body.exam_id),
        "student_id": current_user["id"],
        "status": "active",
    })
    if not exam:
        raise HTTPException(status_code=404, detail="Active exam not found")

    try:
        # Decode the frame
        frame = decode_frame(body.frame_base64)
        h, w = frame.shape[:2]

        # ── AI Pipeline ──────────────────────────────────────────────────────

        # 1. Face Detection
        face_det = get_face_detector().detect(frame)
        face_violations = get_face_detector().get_violations(face_det)

        # 2. Eye Tracking (uses first face landmarks)
        landmarks = face_det["landmarks"][0] if face_det["landmarks"] else None
        eye_analysis = get_eye_tracker().analyze(landmarks)
        eye_violations = get_eye_tracker().get_violations(eye_analysis)

        # 3. Head Pose Estimation
        head_pose = get_head_pose_estimator().estimate(landmarks, w, h)
        head_violations = get_head_pose_estimator().get_violations(head_pose)

        # 4. Phone Detection
        phone_det = get_phone_detector().detect(frame)
        phone_violations = get_phone_detector().get_violations(phone_det)

        # 5. Audio Detection
        audio_analysis = get_audio_detector().analyze(body.audio_level)
        audio_violations = get_audio_detector().get_violations(audio_analysis)

        # 6. Emotion Detection (run every 3 seconds to save CPU)
        scorer = get_scorer(body.exam_id, current_user["id"])
        if scorer.total_violations % 3 == 0:
            emotion_analysis = get_emotion_detector().analyze(frame)
        else:
            emotion_analysis = {"dominant_emotion": "neutral", "is_suspicious": False, "confidence": 0.0}
        emotion_violations = get_emotion_detector().get_violations(emotion_analysis)

        # ── Aggregate Score ──────────────────────────────────────────────────
        score_result = process_frame_violations(
            exam_id=body.exam_id,
            student_id=current_user["id"],
            face_violations=face_violations,
            eye_violations=eye_violations,
            head_violations=head_violations,
            phone_violations=phone_violations,
            audio_violations=audio_violations,
            emotion_violations=emotion_violations,
        )

        current_score = score_result["score"]
        all_violations = face_violations + eye_violations + head_violations + phone_violations + audio_violations + emotion_violations

        # ── Save Violations to DB ────────────────────────────────────────────
        if all_violations:
            await update_exam_score(body.exam_id, current_score)
            # Save each violation
            violation_docs = []
            for vtype, confidence in all_violations:
                weight_map = {v[0]: v[1] for v in score_result["new_violations"]}
                score_added = weight_map.get(vtype, 0)
                doc = violation_document(
                    exam_id=body.exam_id,
                    student_id=current_user["id"],
                    violation_type=vtype,
                    score_added=score_added,
                    confidence=confidence,
                    metadata={
                        "face_count": face_det["face_count"],
                        "gaze_direction": eye_analysis.get("gaze_direction"),
                        "head_yaw": head_pose.get("yaw"),
                        "audio_level": body.audio_level,
                    }
                )
                violation_docs.append(doc)

            if violation_docs:
                await db.violations.insert_many(violation_docs)

            # Notify admin dashboard via WebSocket
            await notify_violation(
                exam_id=body.exam_id,
                student_name=current_user["name"],
                score=current_score,
                violations=[v[0] for v in all_violations],
                warning=score_result["warnings"][0] if score_result["warnings"] else None,
            )

        # Build response
        warning_msg = score_result["warnings"][0] if score_result["warnings"] else None
        return DetectionResult(
            exam_id=body.exam_id,
            timestamp=utcnow(),
            face_count=face_det["face_count"],
            is_looking_away=eye_analysis.get("looking_away", False),
            phone_detected=phone_det["phone_detected"],
            objects_detected=phone_det["objects_detected"],
            emotion=emotion_analysis.get("dominant_emotion", "neutral"),
            head_pose={
                "yaw": head_pose.get("yaw", 0.0),
                "pitch": head_pose.get("pitch", 0.0),
                "roll": head_pose.get("roll", 0.0),
            },
            audio_level=body.audio_level,
            violations=[v[0] for v in all_violations],
            cheating_score=current_score,
            confidence=score_result.get("ai_confidence", 0.5),
            warning_message=warning_msg,
        )

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Frame processing error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Frame processing failed")


@router.post("/browser-event")
async def browser_event(
    body: dict,
    current_user: dict = Depends(require_student),
):
    """
    Handle browser-level events (tab switch, fullscreen exit).
    These come directly from the frontend without requiring a frame.
    """
    exam_id = body.get("exam_id")
    event_type = body.get("event_type")  # "tab_switch" | "fullscreen_exit"

    if not exam_id or not event_type:
        raise HTTPException(status_code=400, detail="Missing exam_id or event_type")

    db = get_database()
    exam = await db.exams.find_one({
        "_id": ObjectId(exam_id),
        "student_id": current_user["id"],
        "status": "active",
    })
    if not exam:
        raise HTTPException(status_code=404, detail="Active exam not found")

    # Apply browser violation to scorer
    scorer = get_scorer(exam_id, current_user["id"])
    score_result = scorer.add_violations([(event_type, 0.95)])
    current_score = score_result["score"]

    # Save violation
    doc = violation_document(
        exam_id=exam_id,
        student_id=current_user["id"],
        violation_type=event_type,
        score_added=score_result["score_added"],
        confidence=0.95,
        metadata={"source": "browser"},
    )
    await db.violations.insert_one(doc)
    await update_exam_score(exam_id, current_score)

    return {
        "cheating_score": current_score,
        "should_auto_submit": score_result["should_auto_submit"],
        "warning": score_result["warnings"][0] if score_result["warnings"] else None,
    }
