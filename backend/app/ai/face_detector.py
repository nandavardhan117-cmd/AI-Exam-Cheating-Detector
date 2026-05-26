"""
Face Detection Module using MediaPipe.
Detects: face presence, face count, face landmarks.
Falls back gracefully if MediaPipe is unavailable.
"""

import cv2
import numpy as np
from typing import Dict, Any, List, Tuple, Optional
from app.utils.logger import setup_logger

logger = setup_logger(__name__)

FACE_CONFIDENCE_THRESHOLD = 0.6
MAX_FACES = 4


class FaceDetector:
    """MediaPipe-based face detector with OpenCV fallback."""

    def __init__(self):
        self._mp_detector = None
        self._cv_detector = None
        self._mode = "none"
        self._init_detector()

    def _init_detector(self):
        """Try MediaPipe first, fall back to OpenCV Haar cascade."""
        try:
            import mediapipe as mp
            self._mp = mp
            self._mp_face = mp.solutions.face_detection.FaceDetection(
                model_selection=1,
                min_detection_confidence=FACE_CONFIDENCE_THRESHOLD
            )
            self._mp_face_mesh = mp.solutions.face_mesh.FaceMesh(
                max_num_faces=MAX_FACES,
                refine_landmarks=True,
                min_detection_confidence=0.5,
                min_tracking_confidence=0.5,
            )
            self._mode = "mediapipe"
            logger.info("✅ FaceDetector using MediaPipe")
        except Exception as e:
            logger.warning(f"MediaPipe unavailable ({e}), falling back to OpenCV")
            try:
                import cv2
                self._cv_detector = cv2.CascadeClassifier(
                    cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
                )
                self._mode = "opencv"
                logger.info("✅ FaceDetector using OpenCV Haar cascade")
            except Exception as e2:
                logger.error(f"OpenCV face detection also failed: {e2}")
                self._mode = "none"

    def detect(self, frame: np.ndarray) -> Dict[str, Any]:
        """
        Detect faces in a frame.
        Returns: face_count, faces list, landmarks, confidence
        """
        if self._mode == "mediapipe":
            return self._detect_mediapipe(frame)
        elif self._mode == "opencv":
            return self._detect_opencv(frame)
        else:
            return self._empty_result()

    def _detect_mediapipe(self, frame: np.ndarray) -> Dict[str, Any]:
        """MediaPipe full detection with mesh landmarks."""
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        result = self._mp_face.process(rgb)
        mesh_result = self._mp_face_mesh.process(rgb)

        faces = []
        if result.detections:
            h, w = frame.shape[:2]
            for det in result.detections:
                bbox = det.location_data.relative_bounding_box
                faces.append({
                    "x": int(bbox.xmin * w),
                    "y": int(bbox.ymin * h),
                    "w": int(bbox.width * w),
                    "h": int(bbox.height * h),
                    "confidence": det.score[0] if det.score else 0.8,
                })

        landmarks_list = []
        if mesh_result.multi_face_landmarks:
            for face_lms in mesh_result.multi_face_landmarks:
                landmarks_list.append(face_lms)

        face_count = len(faces)
        return {
            "face_count": face_count,
            "faces": faces,
            "landmarks": landmarks_list,
            "face_detected": face_count > 0,
            "multiple_faces": face_count > 1,
            "confidence": faces[0]["confidence"] if faces else 0.0,
        }

    def _detect_opencv(self, frame: np.ndarray) -> Dict[str, Any]:
        """OpenCV Haar cascade fallback."""
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        detected = self._cv_detector.detectMultiScale(
            gray, scaleFactor=1.1, minNeighbors=5, minSize=(50, 50)
        )
        faces = []
        if len(detected) > 0:
            for (x, y, w, h) in detected:
                faces.append({"x": int(x), "y": int(y), "w": int(w), "h": int(h), "confidence": 0.75})

        face_count = len(faces)
        return {
            "face_count": face_count,
            "faces": faces,
            "landmarks": [],
            "face_detected": face_count > 0,
            "multiple_faces": face_count > 1,
            "confidence": 0.75 if face_count > 0 else 0.0,
        }

    def _empty_result(self) -> Dict[str, Any]:
        return {
            "face_count": 0, "faces": [], "landmarks": [],
            "face_detected": False, "multiple_faces": False, "confidence": 0.0,
        }

    def get_violations(self, detection: Dict[str, Any]) -> List[Tuple[str, float]]:
        """Extract violations from detection result."""
        violations = []
        if not detection.get("face_detected"):
            violations.append(("no_face", 0.95))
        elif detection.get("multiple_faces"):
            count = detection.get("face_count", 2)
            confidence = min(0.7 + (count - 2) * 0.1, 0.99)
            violations.append(("multiple_faces", confidence))
        return violations


# Singleton
_face_detector: Optional[FaceDetector] = None


def get_face_detector() -> FaceDetector:
    global _face_detector
    if _face_detector is None:
        _face_detector = FaceDetector()
    return _face_detector
