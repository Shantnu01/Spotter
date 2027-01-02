from .base_exercise import BaseExercise


class PullUpDetector(BaseExercise):
    HANG_THRESHOLD = 160
    UP_THRESHOLD = 90
    MIN_VISIBILITY = 0.55

    NOSE = 0
    LEFT_SHOULDER = 11
    LEFT_ELBOW = 13
    LEFT_WRIST = 15
    RIGHT_SHOULDER = 12
    RIGHT_ELBOW = 14
    RIGHT_WRIST = 16

    def __init__(self):
        super().__init__()

    def reset(self) -> None:
        self.reps = 0
        self.stage = None

    def process(self, landmarks) -> dict:
        left_vis = landmarks[self.LEFT_ELBOW].visibility
        right_vis = landmarks[self.RIGHT_ELBOW].visibility

        if left_vis >= right_vis:
            shoulder_idx = self.LEFT_SHOULDER
            elbow_idx = self.LEFT_ELBOW
            wrist_idx = self.LEFT_WRIST
        else:
            shoulder_idx = self.RIGHT_SHOULDER
            elbow_idx = self.RIGHT_ELBOW
            wrist_idx = self.RIGHT_WRIST

        elbow_angle = self.calculate_angle(
            self.get_point(landmarks, shoulder_idx),
            self.get_point(landmarks, elbow_idx),
            self.get_point(landmarks, wrist_idx),
        )

        key_landmarks_visible = (
            landmarks[shoulder_idx].visibility > self.MIN_VISIBILITY
            and landmarks[elbow_idx].visibility > self.MIN_VISIBILITY
            and landmarks[wrist_idx].visibility > self.MIN_VISIBILITY
            and landmarks[self.NOSE].visibility > self.MIN_VISIBILITY
        )

        if key_landmarks_visible:
            if elbow_angle >= self.HANG_THRESHOLD:
                if self.stage == "up":
                    self.reps += 1
                self.stage = "hang"
            elif (
                elbow_angle < self.UP_THRESHOLD
                and self.stage == "hang"
                and landmarks[self.NOSE].y < landmarks[wrist_idx].y
            ):
                self.stage = "up"

        return {
            "reps": self.reps,
            "elbow_angle": int(elbow_angle),
            "stage": self.stage,
            "body_visible": key_landmarks_visible,
        }
