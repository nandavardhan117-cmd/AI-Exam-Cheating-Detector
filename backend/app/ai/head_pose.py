"""
Head Pose Estimation Module using OpenCV solvePnP.
Detects: head turning, looking behind, repeated head movements.
"""

import cv2
import numpy as np
from typing import Dict, Any, List, Tuple, Optional
from app.utils.logger import setup_logger

logger = setup_logger(__name__)

# 3D model points of a generic face
MODEL_POINTS = np.array([
    (0.0, 0.0, 0.0),        # Nose tip
    (0.0, -330.0, -65.0),   # Chin
    (-225.0, 170.0, -135.0), # Left eye corner
    (225.0, 170.0, -135.0),  # Right eye corner
    (-150.0, -150.0, -125.0),# Left mouth corner
    (150.0, -150.0, -125.0), # Right mouth corner
], dtype=np.float64)

# MediaPipe landmark indices for key face points
NOSE_TIP = 1
CHIN = 152
LEFT_EYE_CORNER = 33
RIGHT_EYE_CORNER = 263
LEFT_MOUTH = 61
RIGHT_MOUTH = 291

# Threshold angles (degrees)
YAW_THRESHOLD = 20.0    # Left/right turn threshold
PITCH_THRESHOLD = 15.0   # Up/down tilt threshold
ROLL_THRESHOLD = 25.0    # Tilt threshold


class HeadPoseEstimator:
    """Estimate head pose (yaw, pitch, roll) from face landmarks."""

    def __init__(self):
        self.pose_history: List[Dict[str, float]] = []
        self.max_history = 15
        logger.info("HeadPoseEstimator initialized")

    def _get_2d_points(self, landmarks: List[dict], frame_width: int, frame_height: int) -> np.ndarray:
        """Extract 2D image points from landmarks."""
        indices = [NOSE_TIP, CHIN, LEFT_EYE_CORNER, RIGHT_EYE_CORNER, LEFT_MOUTH, RIGHT_MOUTH]
        points = []
        for idx in indices:
            lm = landmarks[idx]
            x = int(lm["x"] * frame_width)
            y = int(lm["y"] * frame_height)
            points.append([x, y])
        return np.array(points, dtype=np.float64)

    def estimate(self, landmarks: Optional[List[dict]], frame_width: int = 640, frame_height: int = 480) -> Dict[str, Any]:
        """
        Estimate head pose angles from landmarks.

        Returns:
            dict with yaw, pitch, roll, head_turned, looking_away_up
        """
        if not landmarks or len(landmarks) < 300:
            return {"yaw": 0.0, "pitch": 0.0, "roll": 0.0, "head_turned": False}

        try:
            image_points = self._get_2d_points(landmarks, frame_width, frame_height)

            # Camera matrix (approximate)
            focal_length = frame_width
            center = (frame_width / 2, frame_height / 2)
            camera_matrix = np.array([
                [focal_length, 0, center[0]],
                [0, focal_length, center[1]],
                [0, 0, 1],
            ], dtype=np.float64)
            dist_coeffs = np.zeros((4, 1))

            success, rotation_vec, translation_vec = cv2.solvePnP(
                MODEL_POINTS, image_points, camera_matrix, dist_coeffs,
                flags=cv2.SOLVEPNP_ITERATIVE
            )

            if not success:
                return {"yaw": 0.0, "pitch": 0.0, "roll": 0.0, "head_turned": False}

            rotation_mat, _ = cv2.Rodrigues(rotation_vec)
            pose_mat = cv2.hconcat([rotation_mat, translation_vec])
            _, _, _, _, _, _, euler_angles = cv2.decomposeProjectionMatrix(pose_mat)

            pitch = float(euler_angles[0])
            yaw = float(euler_angles[1])
            roll = float(euler_angles[2])

            head_turned = abs(yaw) > YAW_THRESHOLD
            looking_up = pitch < -PITCH_THRESHOLD

            result = {
                "yaw": round(yaw, 2),
                "pitch": round(pitch, 2),
                "roll": round(roll, 2),
                "head_turned": head_turned,
                "looking_up": looking_up,
            }

            self.pose_history.append(result)
            if len(self.pose_history) > self.max_history:
                self.pose_history.pop(0)

            return result

        except Exception as e:
            logger.debug(f"Head pose estimation error: {e}")
            return {"yaw": 0.0, "pitch": 0.0, "roll": 0.0, "head_turned": False}

    def get_violations(self, pose: Dict[str, Any]) -> List[Tuple[str, float]]:
        """Return violations from head pose estimation."""
        violations = []
        if pose.get("head_turned"):
            # Check frequency of head turning in history
            turned_count = sum(1 for p in self.pose_history if p.get("head_turned"))
            confidence = min(0.5 + (turned_count / self.max_history) * 0.45, 0.95)
            if turned_count >= 2:
                violations.append(("head_turned", confidence))
        return violations


# Singleton
_head_pose: HeadPoseEstimator = None


def get_head_pose_estimator() -> HeadPoseEstimator:
    global _head_pose
    if _head_pose is None:
        _head_pose = HeadPoseEstimator()
    return _head_pose
