from .base_exercise import BaseExercise


class RomanianDeadliftDetector(BaseExercise):
    DOWN_THRESHOLD = 105
    UP_THRESHOLD = 160
    MIN_KNEE_ANGLE = 140
    MIN_VISIBILITY = 0.55

    LEFT_SHOULDER = 11
    RIGHT_SHOULDER = 12
    LEFT_HIP = 23
    RIGHT_HIP = 24
    LEFT_KNEE = 25
    RIGHT_KNEE = 26
    LEFT_ANKLE = 27
    RIGHT_ANKLE = 28

    def __init__(self):
        super().__init__()

    def reset(self):
        self.reps = 0
        self.stage = None

    def process(self, landmarks) -> dict:
        left_vis = landmarks[self.LEFT_HIP].visibility
        right_vis = landmarks[self.RIGHT_HIP].visibility

        if left_vis >= right_vis:
            shoulder_idx, hip_idx, knee_idx, ankle_idx = (
                self.LEFT_SHOULDER,
                self.LEFT_HIP,
                self.LEFT_KNEE,
                self.LEFT_ANKLE,
            )
        else:
            shoulder_idx, hip_idx, knee_idx, ankle_idx = (
                self.RIGHT_SHOULDER,
                self.RIGHT_HIP,
                self.RIGHT_KNEE,
                self.RIGHT_ANKLE,
            )

        hip_angle = self.calculate_angle(
            self.get_point(landmarks, shoulder_idx),
            self.get_point(landmarks, hip_idx),
            self.get_point(landmarks, knee_idx),
        )
        knee_angle = self.calculate_angle(
            self.get_point(landmarks, hip_idx),
            self.get_point(landmarks, knee_idx),
            self.get_point(landmarks, ankle_idx),
        )

        key_landmarks_visible = (
            landmarks[shoulder_idx].visibility >= self.MIN_VISIBILITY
            and landmarks[hip_idx].visibility >= self.MIN_VISIBILITY
            and landmarks[knee_idx].visibility >= self.MIN_VISIBILITY
        )

        if key_landmarks_visible:
            if hip_angle <= self.DOWN_THRESHOLD:
                self.stage = "down"
            if hip_angle >= self.UP_THRESHOLD and self.stage == "down":
                self.stage = "up"
                self.reps += 1

        if knee_angle < self.MIN_KNEE_ANGLE:
            hinge_status = "KNEE BEND TOO DEEP"
        elif self.stage == "down":
            hinge_status = "GOOD HINGE"
        elif self.stage == "up":
            hinge_status = "STANDING"
        else:
            hinge_status = "N/A"

        return {
            "reps": self.reps,
            "hip_angle": int(hip_angle),
            "knee_angle": int(knee_angle),
            "hinge_status": hinge_status,
            "body_visible": key_landmarks_visible,
        }
