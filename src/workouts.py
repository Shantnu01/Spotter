from pydantic import BaseModel, Field, field_validator
from datetime import datetime,timezone
from threading import Lock

from .exercises import get_exercises
from uuid import uuid4
from error.ActiveWorkout import ActiveWorkoutExistsError


_active_workouts:dict[str,dict]={}
_workouts_lock = Lock()

class WorkoutPlanRequest(BaseModel):
    exercise: str
    sets: int = Field(ge=0, le=50, strict=True)
    reps_per_set: int = Field(ge=0, le=50, strict=True)

    @field_validator("exercise")
    def validate_exercise(value: str) -> str:
        if value not in get_exercises():
            raise ValueError(f"Unknown exercise: {value}")
        return value





def start_workout(
    session_token: str, user_id: int, plan: WorkoutPlanRequest
) -> dict:
    with _workouts_lock:
        if session_token in _active_workouts:
            raise ActiveWorkoutExistsError

        workout = {
            "workout_id": str(uuid4()),
            "user_id": user_id,
            "plan": {
                "exercise": plan.exercise,
                "sets": plan.sets,
                "reps_per_set": plan.reps_per_set,
            },
            "started_at": datetime.now(timezone.utc).isoformat(),
            "progress": {
                "total_reps": 0,
                "completed_sets": 0,
                "current_set_reps": 0,
            },
        }
        _active_workouts[session_token] = workout
        return workout

def end_workout(session_token: str, workout_id: str) -> dict | None:
    with _workouts_lock:
        workout = _active_workouts.get(session_token)
        if workout is None or workout["workout_id"] != workout_id:
            return None
        return _active_workouts.pop(session_token)