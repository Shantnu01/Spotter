import logging

from .coach.runner import enqueue_coach_event

logger = logging.getLogger(__name__)


def emit_event(event: dict) -> None:
    logger.info("Workout event: %s", event)
    enqueue_coach_event(
    workout_id=event["workout_id"],
    event_type=event["type"],
    exercise=event["exercise"],
    metrics=event.get("progress", {}),
)
    print(event)
