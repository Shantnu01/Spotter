from threading import Lock
import time
import base64
from collections import deque
from concurrent.futures import ThreadPoolExecutor


from .graph import coach_graph

_executor = ThreadPoolExecutor(max_workers=4)
_feedback_queues: dict[str, deque[dict]] = {} #hold queue that store finished  feedback items
_in_flight: set[str] = set()  #mark a workout that is currently processing
_queue_lock = Lock()

_last_spoken_at: dict[str, float] = {}
_cooldown_lock = Lock()

STALE_SECONDS = 3600


def clear_session(session_id: str) -> None:
    with _cooldown_lock:
        _last_spoken_at.pop(session_id, None)


def set_last_spoken(session_id: str, now: float) -> None:
    with _cooldown_lock:
        _last_spoken_at[session_id] = now
        if len(_last_spoken_at) > 1000:
            stale_ids = [
                sid for sid, ts in _last_spoken_at.items() if now - ts > STALE_SECONDS
            ]
            for sid in stale_ids:
                _last_spoken_at.pop(sid, None)


def run_coach_event(
    session_id: str,
    event_type: str,
    exercise: str,
    metrics: dict[str, object],
    now: float | None = None,
) -> dict:
    if now is None:
        now = time.monotonic()

    with _cooldown_lock:
        last_spoken_at = _last_spoken_at.get(session_id)

    result = coach_graph.invoke(
        {
            "event_type": event_type,
            "exercise": exercise,
            "metrics": metrics,
            "now": now,
            "last_spoken_at": last_spoken_at,
        }
    )

    if result.get("should_speak"):
        set_last_spoken(session_id, now)

    if event_type == "workout_completed":
        clear_session(session_id)

    return result


def enqueue_coach_event(workout_id, event_type, exercise, metrics):
    with _queue_lock:
        if event_type == "frame_metrics" and workout_id in _in_flight:
            return
        if event_type == "frame_metrics":
            _in_flight.add(workout_id)

    def _worker():
        try:
            result = run_coach_event(workout_id, event_type, exercise, metrics)

            if result.get("should_speak"):
                msg = {
                    "type": "coach_feedback",
                    "event_type": event_type,
                    "text": result["feedback_text"],
                    "audio_base64": (
                        base64.b64encode(result["audio_bytes"]).decode("ascii")
                        if result.get("audio_bytes")
                        else None
                    ),
                }
                with _queue_lock:
                    #apppends the result of the  workout_id
                    _feedback_queues.setdefault(workout_id, deque()).append(msg)
        finally:
            if event_type == "frame_metrics":
                with _queue_lock:
                    _in_flight.discard(workout_id)
 
    _executor.submit(_worker)


def pop_feedback(workout_id: str) -> list[dict]:
    with _queue_lock:
        q = _feedback_queues.pop(workout_id, None)
        return list(q) if q else []
            
      
            
