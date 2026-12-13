import logging

logger = logging.getLogger(__name__)


def emit_event(event: dict) -> None:
    logger.info("Workout event: %s", event)
    print(event)
