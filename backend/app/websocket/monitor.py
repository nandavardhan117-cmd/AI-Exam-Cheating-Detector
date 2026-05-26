"""
WebSocket Monitor — Real-time communication for admin and student exam monitoring.
Handles: live alerts, score updates, admin dashboard, student notifications.
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from typing import Dict, Set, Optional
import json
import asyncio
from datetime import datetime, timezone
from app.utils.jwt_utils import get_token_data
from app.utils.logger import setup_logger

logger = setup_logger(__name__)
router = APIRouter()


class ConnectionManager:
    """Manages all WebSocket connections for students and admins."""

    def __init__(self):
        # exam_id -> student WebSocket
        self.student_connections: Dict[str, WebSocket] = {}
        # Set of admin WebSocket connections
        self.admin_connections: Set[WebSocket] = set()

    async def connect_student(self, exam_id: str, websocket: WebSocket):
        await websocket.accept()
        self.student_connections[exam_id] = websocket
        logger.info(f"Student WS connected for exam: {exam_id}")

    async def connect_admin(self, websocket: WebSocket):
        await websocket.accept()
        self.admin_connections.add(websocket)
        logger.info(f"Admin WS connected (total admins: {len(self.admin_connections)})")

    def disconnect_student(self, exam_id: str):
        self.student_connections.pop(exam_id, None)
        logger.info(f"Student WS disconnected: {exam_id}")

    def disconnect_admin(self, websocket: WebSocket):
        self.admin_connections.discard(websocket)
        logger.info(f"Admin WS disconnected (remaining: {len(self.admin_connections)})")

    async def send_to_student(self, exam_id: str, message: dict):
        """Send message to a specific student by exam ID."""
        ws = self.student_connections.get(exam_id)
        if ws:
            try:
                await ws.send_text(json.dumps(message, default=str))
            except Exception as e:
                logger.warning(f"Failed to send to student {exam_id}: {e}")
                self.disconnect_student(exam_id)

    async def broadcast_to_admins(self, message: dict):
        """Broadcast message to all connected admins."""
        if not self.admin_connections:
            return

        disconnected = set()
        for ws in self.admin_connections.copy():
            try:
                await ws.send_text(json.dumps(message, default=str))
            except Exception as e:
                logger.warning(f"Failed to send to admin: {e}")
                disconnected.add(ws)

        for ws in disconnected:
            self.admin_connections.discard(ws)

    def get_active_students_count(self) -> int:
        return len(self.student_connections)

    def get_active_admins_count(self) -> int:
        return len(self.admin_connections)


# Global connection manager
manager = ConnectionManager()


async def notify_violation(
    exam_id: str,
    student_name: str,
    score: float,
    violations: list,
    warning: Optional[str] = None,
):
    """
    Notify admins of a violation and send warning to student.
    Called by the detection pipeline.
    """
    timestamp = datetime.now(timezone.utc).isoformat()

    # Alert to admins
    admin_message = {
        "type": "violation_alert",
        "exam_id": exam_id,
        "student_name": student_name,
        "cheating_score": score,
        "violations": violations,
        "timestamp": timestamp,
    }
    await manager.broadcast_to_admins(admin_message)

    # Warning to student
    if warning:
        student_message = {
            "type": "warning",
            "message": warning,
            "cheating_score": score,
            "violations": violations,
            "timestamp": timestamp,
        }
        await manager.send_to_student(exam_id, student_message)


@router.websocket("/ws/monitor")
async def websocket_monitor(
    websocket: WebSocket,
    token: str = Query(...),
    role: str = Query(default="student"),
    exam_id: str = Query(default=""),
):
    """
    WebSocket endpoint for real-time monitoring.

    Query params:
    - token: JWT auth token
    - role: "student" | "admin"
    - exam_id: Required for students
    """
    # Authenticate
    token_data = get_token_data(token)
    if not token_data:
        await websocket.close(code=4001, reason="Invalid token")
        return

    user_role = token_data.get("role", "student")

    if user_role == "admin" or role == "admin":
        # Admin connection
        await manager.connect_admin(websocket)
        try:
            # Send initial status
            await websocket.send_text(json.dumps({
                "type": "connected",
                "message": "Admin monitoring connected",
                "active_students": manager.get_active_students_count(),
            }))

            # Keep alive — receive pings from admin
            while True:
                try:
                    data = await asyncio.wait_for(websocket.receive_text(), timeout=30.0)
                    msg = json.loads(data)

                    if msg.get("type") == "ping":
                        await websocket.send_text(json.dumps({
                            "type": "pong",
                            "active_students": manager.get_active_students_count(),
                        }))
                except asyncio.TimeoutError:
                    # Send keepalive ping
                    await websocket.send_text(json.dumps({"type": "keepalive"}))

        except WebSocketDisconnect:
            manager.disconnect_admin(websocket)

    else:
        # Student connection
        if not exam_id:
            await websocket.close(code=4002, reason="exam_id required for students")
            return

        await manager.connect_student(exam_id, websocket)
        try:
            await websocket.send_text(json.dumps({
                "type": "connected",
                "message": "Exam monitoring active",
                "exam_id": exam_id,
            }))

            while True:
                try:
                    data = await asyncio.wait_for(websocket.receive_text(), timeout=60.0)
                    msg = json.loads(data)

                    # Handle score update request
                    if msg.get("type") == "score_request":
                        from app.ai.cheating_scorer import get_scorer
                        scorer = get_scorer(exam_id, token_data.get("sub", ""))
                        await websocket.send_text(json.dumps({
                            "type": "score_update",
                            "cheating_score": scorer.get_current_score(),
                        }))

                except asyncio.TimeoutError:
                    await websocket.send_text(json.dumps({"type": "keepalive"}))

        except WebSocketDisconnect:
            manager.disconnect_student(exam_id)
