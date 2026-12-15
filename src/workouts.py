from datetime import datetime, timezone
from threading import Lock
import time
from uuid import uuid4

from database.history import record_completed_sets
from error.ActiveWorkout import ActiveWorkoutExistsError
from schemas.workout import WorkoutPlanRequest
from .workout_events import emit_event

_active_workouts: dict[str, dict] = {}
_session_locks: dict[str, Lock] = {}
_workouts_lock = Lock()


def _get_session_lock(session_token: str) -> Lock:
    with _workouts_lock:
        lock = _session_locks.get(session_token)
        if lock is None:
            lock = Lock()
            _session_locks[session_token] = lock
        return lock


def start_workout(
    session_token: str, user_id: int, plan: WorkoutPlanRequest
) -> dict:
    with _get_session_lock(session_token):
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
            "last_saved_sets": 0,
            "set_started_at": time.monotonic(),
            "target_completion_emitted": False,
            "progress": {
                "total_reps": 0,
                "completed_sets": 0,
                "current_set_reps": 0,
            },
            "form": {
                "pose_detected": False,
            },
        }
        _active_workouts[session_token] = workout
        event = {
            "type": "workout_started",
            "workout_id": workout["workout_id"],
            "exercise": workout["plan"]["exercise"],
            "progress": workout["progress"].copy(),
        }

    emit_event(event)
    return workout


def end_workout(session_token: str, workout_id: str) -> dict | None:
    with _get_session_lock(session_token):
        workout = _active_workouts.get(session_token)
        if workout is None or workout["workout_id"] != workout_id:
            return None
        out = _active_workouts.pop(session_token)
        with _workouts_lock:
            _session_locks.pop(session_token, None)
        event = {
            "type": "workout_completed",
            "workout_id": workout["workout_id"],
            "exercise": workout["plan"]["exercise"],
            "progress": workout["progress"].copy(),
            "reason": "manual_end",
        }

    emit_event(event)
    return out


def apply_metrics(
    session_token: str,
    workout_id: str,
    total_reps: int,
    form: dict | None = None,
) -> dict[str, int] | None:
    events_to_emit: list[dict] = []
    with _get_session_lock(session_token):
        workout = _active_workouts.get(session_token)
        if workout is None or workout["workout_id"] != workout_id:
            return None

        plan = workout["plan"]
        has_positive_target = plan["sets"] > 0 and plan["reps_per_set"] > 0
        if has_positive_target:
            completed_sets, current_set_reps = divmod(
                total_reps, plan["reps_per_set"]
            )
        else:
            completed_sets, current_set_reps = 0, 0

        new_sets = completed_sets - workout["last_saved_sets"]
        if new_sets > 0:
            now = time.monotonic()
            elapsed_seconds = now - workout["set_started_at"]
            record_completed_sets(
                user_id=workout["user_id"],
                exercise_name=plan["exercise"],
                reps=new_sets * plan["reps_per_set"],
                sets=new_sets,
                elapsed_seconds=elapsed_seconds,
            )
            workout["last_saved_sets"] = completed_sets
            workout["set_started_at"] = now

        workout["progress"] = {
            "total_reps": total_reps,
            "completed_sets": completed_sets,
            "current_set_reps": current_set_reps,
        }
        if form is not None:
            workout["form"] = form.copy()
        progress_copy = workout["progress"].copy()

        if new_sets > 0:
            events_to_emit.append(
                {
                    "type": "set_completed",
                    "workout_id": workout["workout_id"],
                    "exercise": plan["exercise"],
                    "progress": progress_copy.copy(),
                    "new_sets": new_sets,
                }
            )

        if (
            has_positive_target
            and completed_sets >= plan["sets"]
            and not workout["target_completion_emitted"]
        ):
            workout["target_completion_emitted"] = True
            events_to_emit.append(
                {
                    "type": "workout_completed",
                    "workout_id": workout["workout_id"],
                    "exercise": plan["exercise"],
                    "progress": progress_copy.copy(),
                    "reason": "target_reached",
                }
            )

    for event in events_to_emit:
        emit_event(event)

    return progress_copy


def get_active_workout(session_token,workout_id):
    with _get_session_lock(session_token):
        workout = _active_workouts.get(session_token)
        if workout is None or workout["workout_id"] != workout_id:
                    return None
        else :
            return workout


def set_pose_not_detected(session_token: str, workout_id: str) -> None:
    with _get_session_lock(session_token):
        workout = _active_workouts.get(session_token)
        if workout is None or workout["workout_id"] != workout_id:
            return
        form = workout.get("form", {}).copy()
        form["pose_detected"] = False
        workout["form"] = form


def get_workout_snapshot(session_token: str, workout_id: str) -> dict | None:
    with _get_session_lock(session_token):
        workout = _active_workouts.get(session_token)
        if workout is None or workout["workout_id"] != workout_id:
            return None
        return {
            "progress": workout["progress"].copy(),
            "form": workout.get("form", {"pose_detected": False}).copy(),
        }
            
        
   

