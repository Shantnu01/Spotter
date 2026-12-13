from .base_exercise import BaseExercise


class JumpDetector(BaseExercise):
    CALIBRATION_FRAMES = 5
    MIN_VISIBILITY = 0.7
    ANKLE_RISE_MARGIN = 0.04
    HIP_RISE_MARGIN = 0.04
    LAND_TOLERANCE = 0.025
    LAND_FRAMES = 2

    LEFT_HIP = 23
    RIGHT_HIP = 24
    LEFT_ANKLE = 27
    RIGHT_ANKLE = 28

    def __init__(
        self,
        calibration_frames: int = CALIBRATION_FRAMES,
        ankle_rise_margin: float = ANKLE_RISE_MARGIN,
        hip_rise_margin: float = HIP_RISE_MARGIN,
        land_tolerance: float = LAND_TOLERANCE,
        land_frames: int = LAND_FRAMES,
    ):
        super().__init__()
        self.calibration_frames = calibration_frames
        self.ankle_rise_margin = ankle_rise_margin
        self.hip_rise_margin = hip_rise_margin
        self.land_tolerance = land_tolerance
        self.land_frames = land_frames
        self._calibration_samples: list[tuple[float, float, float]] = []
        self._baseline: tuple[float, float, float] | None = None
        self._land_counter = 0

    def reset(self) -> None:
        self.reps = 0
        self.stage = None
        self._calibration_samples = []
        self._baseline = None
        self._land_counter = 0

    def process(self, landmarks) -> dict:
        required = (
            self.LEFT_HIP,
            self.RIGHT_HIP,
            self.LEFT_ANKLE,
            self.RIGHT_ANKLE,
        )
        if not all(landmarks[idx].visibility > self.MIN_VISIBILITY for idx in required):
            return {"reps": self.reps, "stage": self.stage}

        left_ankle_y = landmarks[self.LEFT_ANKLE].y
        right_ankle_y = landmarks[self.RIGHT_ANKLE].y
        hip_mid_y = (
            landmarks[self.LEFT_HIP].y + landmarks[self.RIGHT_HIP].y
        ) / 2

        if self._baseline is None:
            self._calibration_samples.append(
                (left_ankle_y, right_ankle_y, hip_mid_y)
            )
            if len(self._calibration_samples) >= self.calibration_frames:
                n = len(self._calibration_samples)
                self._baseline = (
                    sum(s[0] for s in self._calibration_samples) / n,
                    sum(s[1] for s in self._calibration_samples) / n,
                    sum(s[2] for s in self._calibration_samples) / n,
                )
                self.stage = "grounded"
            return {"reps": self.reps, "stage": self.stage}

        base_la, base_ra, base_hip = self._baseline
        is_airborne = (
            left_ankle_y <= base_la - self.ankle_rise_margin
            and right_ankle_y <= base_ra - self.ankle_rise_margin
            and hip_mid_y <= base_hip - self.hip_rise_margin
        )

        if is_airborne:
            self.stage = "airborne"
            self._land_counter = 0
        elif self.stage == "airborne":
            is_landed = (
                abs(left_ankle_y - base_la) <= self.land_tolerance
                and abs(right_ankle_y - base_ra) <= self.land_tolerance
            )
            if is_landed:
                self._land_counter += 1
                if self._land_counter >= self.land_frames:
                    self.reps += 1
                    self.stage = "grounded"
                    self._land_counter = 0
            else:
                self._land_counter = 0

        return {"reps": self.reps, "stage": self.stage}
