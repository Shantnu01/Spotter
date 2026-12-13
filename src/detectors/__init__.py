from .base_exercise import BaseExercise
from .biceps_curl import BicepsCurlDetector
from .jump import JumpDetector
from .lunges import LungesDetector
from .pullup import PullUpDetector
from .pushup import PushUpDetector
from .shoulder_press import ShoulderPressDetector
from .squat import SquatDetector

_DETECTOR_MAP: dict[str, type[BaseExercise]] = {
    "Squats": SquatDetector,
    "Push-ups": PushUpDetector,
    "Biceps Curls (Dumbbell)": BicepsCurlDetector,
    "Shoulder Press": ShoulderPressDetector,
    "Lunges": LungesDetector,
    "Pull-ups": PullUpDetector,
    "Vertical Jumps": JumpDetector,
}


def get_detector(exercise_name: str) -> BaseExercise:
    detector_cls = _DETECTOR_MAP.get(exercise_name)
    if detector_cls is None:
        raise ValueError(f"No detector available for exercise: {exercise_name}")
    return detector_cls()
