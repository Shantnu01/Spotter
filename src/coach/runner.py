from threading import Lock
import time

from .graph import coach_graph

_last_spoken_at: dict[str, float] = {}
_lock = Lock()

STALE_SECONDS = 3600


def clear_session(session_id: str) -> None:
    with _lock:
        _last_spoken_at.pop(session_id, None)


def set_last_spoken(session_id: str, now: float) -> None:
    with _lock:
        _last_spoken_at[session_id] = now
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

    with _lock:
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

