"""
Pydantic models (schemas) for request/response validation.
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


# ── Enums ────────────────────────────────────────────────────────────────────

class UserRole(str, Enum):
    STUDENT = "student"
    ADMIN = "admin"


class ExamStatus(str, Enum):
    PENDING = "pending"
    ACTIVE = "active"
    COMPLETED = "completed"
    FLAGGED = "flagged"


class ViolationType(str, Enum):
    NO_FACE = "no_face"
    MULTIPLE_FACES = "multiple_faces"
    LOOKING_AWAY = "looking_away"
    PHONE_DETECTED = "phone_detected"
    TAB_SWITCH = "tab_switch"
    FULLSCREEN_EXIT = "fullscreen_exit"
    TALKING_DETECTED = "talking_detected"
    SUSPICIOUS_EMOTION = "suspicious_emotion"
    HEAD_TURNED = "head_turned"


# ── Auth Schemas ──────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8)
    role: UserRole = UserRole.STUDENT


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


# ── Exam Schemas ──────────────────────────────────────────────────────────────

class ExamStartRequest(BaseModel):
    exam_title: str = Field(..., min_length=3, max_length=200)
    duration_minutes: int = Field(..., ge=5, le=480)


class ExamEndRequest(BaseModel):
    exam_id: str
    reason: str = "completed"  # completed | auto_submitted | manual


class ExamResponse(BaseModel):
    id: str
    title: str
    student_id: str
    status: ExamStatus
    duration_minutes: int
    started_at: Optional[datetime]
    ended_at: Optional[datetime]
    cheating_score: float
    violations_count: int


# ── Detection Schemas ──────────────────────────────────────────────────────────

class FrameDetectionRequest(BaseModel):
    exam_id: str
    frame_base64: str  # Base64 encoded image frame
    timestamp: Optional[datetime] = None
    audio_level: float = 0.0  # 0.0 - 1.0


class DetectionResult(BaseModel):
    exam_id: str
    timestamp: datetime
    face_count: int
    is_looking_away: bool
    phone_detected: bool
    objects_detected: List[str]
    emotion: Optional[str]
    head_pose: Dict[str, float]
    audio_level: float
    violations: List[str]
    cheating_score: float
    confidence: float
    warning_message: Optional[str]


# ── Violation Schemas ──────────────────────────────────────────────────────────

class ViolationCreate(BaseModel):
    exam_id: str
    student_id: str
    violation_type: ViolationType
    score_added: float
    confidence: float
    screenshot_base64: Optional[str] = None
    metadata: Dict[str, Any] = {}


class ViolationResponse(BaseModel):
    id: str
    exam_id: str
    violation_type: str
    score_added: float
    confidence: float
    timestamp: datetime
    metadata: Dict[str, Any]


# ── Report Schemas ──────────────────────────────────────────────────────────────

class ReportResponse(BaseModel):
    id: str
    exam_id: str
    student_id: str
    student_name: str
    exam_title: str
    final_score: float
    cheating_probability: float
    verdict: str  # "clean" | "suspicious" | "cheating"
    violations: List[ViolationResponse]
    timeline: List[Dict[str, Any]]
    ai_summary: str
    created_at: datetime


# ── Analytics Schemas ──────────────────────────────────────────────────────────

class AnalyticsResponse(BaseModel):
    total_exams: int
    total_students: int
    flagged_exams: int
    avg_cheating_score: float
    violations_by_type: Dict[str, int]
    exams_over_time: List[Dict[str, Any]]
    top_violations: List[Dict[str, Any]]


# ── WebSocket Schemas ──────────────────────────────────────────────────────────

class WSMessage(BaseModel):
    type: str  # "alert" | "score_update" | "frame_result" | "status"
    exam_id: Optional[str] = None
    data: Dict[str, Any] = {}
    timestamp: Optional[datetime] = None


class LiveStudentStatus(BaseModel):
    student_id: str
    student_name: str
    exam_id: str
    exam_title: str
    cheating_score: float
    violations_count: int
    last_alert: Optional[str]
    is_connected: bool
    started_at: datetime
