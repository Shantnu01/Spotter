from .base_exercise import BaseExercise


class CalfRaiseDetector(BaseExercise):
    UP_THRESHOLD = 0.035
    DOWN_THRESHOLD = 0.015
    MIN_VISIBILITY = 0.55

    LEFT_HEEL = 29
    RIGHT_HEEL = 30
    LEFT_FOOT_INDEX = 31
    RIGHT_FOOT_INDEX = 32

    def __init__(self):
        super().__init__()

    def reset(self):
        self.reps = 0
        self.stage = None

    def process(self, landmarks) -> dict:
        left_vis = landmarks[self.LEFT_HEEL].visibility
        right_vis = landmarks[self.RIGHT_HEEL].visibility

        if left_vis >= right_vis:
            heel_idx, foot_idx = self.LEFT_HEEL, self.LEFT_FOOT_INDEX
        else:
            heel_idx, foot_idx = self.RIGHT_HEEL, self.RIGHT_FOOT_INDEX

        heel_lift = landmarks[foot_idx].y - landmarks[heel_idx].y

        key_landmarks_visible = (
            landmarks[heel_idx].visibility >= self.MIN_VISIBILITY
            and landmarks[foot_idx].visibility >= self.MIN_VISIBILITY
        )

        if key_landmarks_visible:
            if heel_lift >= self.UP_THRESHOLD:
                self.stage = "up"
            if heel_lift <= self.DOWN_THRESHOLD and self.stage == "up":
                self.stage = "down"
                self.reps += 1

        if heel_lift >= self.UP_THRESHOLD:
            raise_status = "FULL RAISE"
        elif self.stage == "up":
            raise_status = "LOWERING"
        else:
            raise_status = "LOW RAISE"

        return {
            "reps": self.reps,
            "heel_lift": round(heel_lift, 3),
            "raise_status": raise_status,
            "body_visible": key_landmarks_visible,
        }
