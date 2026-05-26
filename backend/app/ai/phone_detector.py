"""
Phone/Object Detection Module using YOLOv8.
Detects: cell phones, books, additional screens.
Model: yolov8n.pt (in models/ directory, auto-downloaded by download_model.py)
Falls back gracefully if model or torch/ultralytics is unavailable.
"""

import cv2
import numpy as np
import os
from typing import Dict, Any, List, Tuple, Optional
from app.utils.logger import setup_logger

logger = setup_logger(__name__)

# COCO class IDs for objects we care about
PHONE_CLASS_ID = 67       # cell phone
BOOK_CLASS_ID = 73        # book
LAPTOP_CLASS_ID = 63      # laptop (additional screen)
TV_CLASS_ID = 62          # tv monitor

TARGET_CLASSES = {
    PHONE_CLASS_ID: "cell_phone",
    BOOK_CLASS_ID: "book",
    LAPTOP_CLASS_ID: "laptop",
    TV_CLASS_ID: "tv_monitor",
}

DETECTION_CONFIDENCE = 0.45
PHONE_VIOLATION_THRESHOLD = 0.50


class PhoneDetector:
    """YOLOv8-based phone and forbidden object detector with graceful fallback."""

    def __init__(self, model_path: str = None):
        self._model = None
        self._available = False

        # Determine model path
        if model_path is None:
            base_dir = os.path.dirname(
                os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            )
            model_path = os.path.join(base_dir, "models", "yolov8n.pt")

        self._model_path = model_path
        self._init_model()

    def _init_model(self):
        """Try to load YOLO model, fail gracefully if torch/DLL unavailable."""
        if not os.path.exists(self._model_path):
            logger.warning(
                f"YOLOv8 model not found at {self._model_path}. "
                "Phone detection disabled. Run: python download_model.py"
            )
            return

        try:
            from ultralytics import YOLO
            self._model = YOLO(self._model_path)
            self._available = True
            logger.info(f"[OK] PhoneDetector loaded YOLOv8 from: {self._model_path}")
        except Exception as e:
            logger.warning(
                f"YOLOv8/torch unavailable ({type(e).__name__}: {e}). "
                "Phone detection disabled. Install Visual C++ Redistributable: "
                "https://aka.ms/vs/17/release/vc_redist.x64.exe"
            )
            self._available = False

    def detect(self, frame: np.ndarray) -> Dict[str, Any]:
        """Run YOLO detection on a frame."""
        if not self._available or self._model is None:
            return self._empty_result()

        try:
            results = self._model(frame, verbose=False, conf=DETECTION_CONFIDENCE)
            detections = []
            phone_detected = False
            objects_detected = []

            for result in results:
                if result.boxes is None:
                    continue
                for box in result.boxes:
                    class_id = int(box.cls[0])
                    confidence = float(box.conf[0])

                    if class_id in TARGET_CLASSES:
                        label = TARGET_CLASSES[class_id]
                        x1, y1, x2, y2 = map(int, box.xyxy[0])
                        detections.append({
                            "label": label,
                            "confidence": round(confidence, 3),
                            "bbox": [x1, y1, x2, y2],
                            "class_id": class_id,
                        })
                        objects_detected.append(label)
                        if class_id == PHONE_CLASS_ID and confidence >= PHONE_VIOLATION_THRESHOLD:
                            phone_detected = True

            return {
                "phone_detected": phone_detected,
                "objects_detected": list(set(objects_detected)),
                "detections": detections,
                "total_objects": len(detections),
            }
        except Exception as e:
            logger.error(f"YOLO detection error: {e}")
            return self._empty_result()

    def _empty_result(self) -> Dict[str, Any]:
        return {
            "phone_detected": False,
            "objects_detected": [],
            "detections": [],
            "total_objects": 0,
        }

    def get_violations(self, detection: Dict[str, Any]) -> List[Tuple[str, float]]:
        """Return violations from YOLO detection results."""
        violations = []
        if detection.get("phone_detected"):
            phone_dets = [d for d in detection["detections"] if d["label"] == "cell_phone"]
            confidence = max((d["confidence"] for d in phone_dets), default=0.75)
            violations.append(("phone_detected", confidence))
        return violations


# Singleton
_phone_detector: Optional[PhoneDetector] = None


def get_phone_detector() -> PhoneDetector:
    global _phone_detector
    if _phone_detector is None:
        from app.database.mongodb import settings
        _phone_detector = PhoneDetector(model_path=settings.YOLO_MODEL_PATH)
    return _phone_detector
