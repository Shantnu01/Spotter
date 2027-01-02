from .base_exercise import BaseExercise
from .biceps_curl import BicepsCurlDetector
from .calf_raise import CalfRaiseDetector
from .dumbbell_row import DumbbellRowDetector
from .glute_bridge import GluteBridgeDetector
from .jump import JumpDetector
from .lunges import LungesDetector
from .pullup import PullUpDetector
from .pushup import PushUpDetector
from .romanian_deadlift import RomanianDeadliftDetector
from .shoulder_press import ShoulderPressDetector
from .squat import SquatDetector
from .tricep_extension import TricepExtensionDetector

_DETECTOR_MAP: dict[str, type[BaseExercise]] = {
    "Squats": SquatDetector,
    "Push-ups": PushUpDetector,
    "Biceps Curls (Dumbbell)": BicepsCurlDetector,
    "Bicep curls": BicepsCurlDetector,
    "Shoulder Press": ShoulderPressDetector,
    "Shoulder press": ShoulderPressDetector,
    "Lunges": LungesDetector,
    "Reverse lunges": LungesDetector,
    "Romanian deadlifts": RomanianDeadliftDetector,
    "Glute bridges": GluteBridgeDetector,
    "Calf raises": CalfRaiseDetector,
    "Dumbbell rows": DumbbellRowDetector,
    "Tricep extensions": TricepExtensionDetector,
    "Pull-ups": PullUpDetector,
    "Vertical Jumps": JumpDetector,
}


def get_detector(exercise_name: str) -> BaseExercise:
    detector_cls = _DETECTOR_MAP.get(exercise_name)
    if detector_cls is None:
        raise ValueError(f"No detector available for exercise: {exercise_name}")
    return detector_cls()
