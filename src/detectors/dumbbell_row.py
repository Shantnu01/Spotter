from .base_exercise import BaseExercise


class DumbbellRowDetector(BaseExercise):
    UP_THRESHOLD = 90
    DOWN_THRESHOLD = 150
    MIN_VISIBILITY = 0.55

    LEFT_SHOULDER = 11
    RIGHT_SHOULDER = 12
    LEFT_ELBOW = 13
    RIGHT_ELBOW = 14
    LEFT_WRIST = 15
    RIGHT_WRIST = 16

    def __init__(self):
        super().__init__()

    def reset(self):
        self.reps = 0
        self.stage = None

    def process(self, landmarks) -> dict:
        left_vis = landmarks[self.LEFT_ELBOW].visibility
        right_vis = landmarks[self.RIGHT_ELBOW].visibility

        if left_vis >= right_vis:
            shoulder_idx, elbow_idx, wrist_idx = (
                self.LEFT_SHOULDER,
                self.LEFT_ELBOW,
                self.LEFT_WRIST,
            )
        else:
            shoulder_idx, elbow_idx, wrist_idx = (
                self.RIGHT_SHOULDER,
                self.RIGHT_ELBOW,
                self.RIGHT_WRIST,
            )

        elbow_angle = self.calculate_angle(
            self.get_point(landmarks, shoulder_idx),
            self.get_point(landmarks, elbow_idx),
            self.get_point(landmarks, wrist_idx),
        )

        key_landmarks_visible = (
            landmarks[shoulder_idx].visibility >= self.MIN_VISIBILITY
            and landmarks[elbow_idx].visibility >= self.MIN_VISIBILITY
            and landmarks[wrist_idx].visibility >= self.MIN_VISIBILITY
        )

        if key_landmarks_visible:
            if elbow_angle <= self.UP_THRESHOLD:
                self.stage = "up"
            if elbow_angle >= self.DOWN_THRESHOLD and self.stage == "up":
                self.stage = "down"
                self.reps += 1

        if elbow_angle <= self.UP_THRESHOLD:
            pull_status = "FULL PULL"
        elif self.stage == "down":
            pull_status = "EXTENDED"
        else:
            pull_status = "PULL HIGHER"

        return {
            "reps": self.reps,
            "elbow_angle": int(elbow_angle),
            "pull_status": pull_status,
            "body_visible": key_landmarks_visible,
        }
