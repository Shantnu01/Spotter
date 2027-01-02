from datetime import datetime, timezone

from langchain_core.runnables import RunnableConfig
from langchain_core.tools import tool

from database.fitness import get_profile, get_user_eligibility, list_catalog
from database.history import get_daily_history
from src.recommendations import get_recommendations, get_todays_workout_view


def _get_user_id(config: RunnableConfig) -> int:
    user_id = config.get("configurable", {}).get("user_id")
    if user_id is None:
        raise ValueError("Missing authenticated user_id in config")
    return user_id


@tool
def get_my_profile(config: RunnableConfig) -> dict | None:
    """Return the authenticated user's fitness profile."""
    return get_profile(_get_user_id(config))


@tool
def get_my_eligibility(config: RunnableConfig) -> list[dict]:
    """Return precomputed exercise safety statuses for this user."""
    return get_user_eligibility(_get_user_id(config))


@tool
def get_my_history(config: RunnableConfig) -> list[dict]:
    """Return the authenticated user's completed workout history."""
    return get_daily_history(_get_user_id(config))


@tool
def get_my_schedule(config: RunnableConfig) -> dict:
    """Return today's scheduled workouts across active plans."""
    today = datetime.now(timezone.utc).date()
    return get_todays_workout_view(_get_user_id(config), today)


@tool
def get_my_recommendations(config: RunnableConfig) -> dict | None:
    """Return today's personalized Daily Mix and suggestions."""
    user_id = _get_user_id(config)
    profile = get_profile(user_id)
    if profile is None:
        return None
    today = datetime.now(timezone.utc).date()
    return get_recommendations(
        user_id, profile, list_catalog(), get_daily_history(user_id), today
    )


READ_ONLY_TOOLS = [
    get_my_profile,
    get_my_eligibility,
    get_my_history,
    get_my_schedule,
    get_my_recommendations,
]