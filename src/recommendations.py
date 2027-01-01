from datetime import date
import hashlib

from database.recommendations import (
    get_daily_recommendation,
    get_todays_scheduled_workouts,
    save_daily_recommendation,
)
from .eligibility import filter_eligible_exercises

SUGGESTION_SLOTS = 3
DAILY_MIX_SIZE = 3

GOAL_MUSCLE_MAP: dict[str, set[str]] = {
    "strength": {"quads", "glutes", "hamstrings", "chest", "back", "shoulders"},
    "legs": {"quads", "glutes", "hamstrings", "calves"},
    "glutes": {"glutes", "hamstrings"},
    "upper_body": {"chest", "back", "shoulders", "biceps", "triceps"},
    "arms": {"biceps", "triceps"},
    "core": {"core"},
    "fat_loss": {"quads", "glutes", "chest", "back", "core"},
}


def _hash_tiebreak(seed_key: str, name: str) -> float:
    digest = hashlib.sha256(f"{seed_key}:{name}".encode()).digest()
    return int.from_bytes(digest[:4], "big") / 2**32


def _last_done_days_ago(history: list[dict], rec_date: date) -> dict[str, int]:
    days_map: dict[str, int] = {}
    for row in history:
        ex_name = row["exercise"].lower()
        row_date = date.fromisoformat(row["date"])
        diff = max(0, (rec_date - row_date).days)
        if ex_name not in days_map or diff < days_map[ex_name]:
            days_map[ex_name] = diff
    return days_map


def rank_daily_mix(
    eligible: list[dict],
    profile: dict,
    history: list[dict],
    rec_date: date,
    seed_key: str,
) -> list[dict]:
    goals = set(profile.get("goals", []))
    target_muscles = set(goals)
    for g in goals:
        target_muscles |= GOAL_MUSCLE_MAP.get(g, set())

    user_equipment = set(profile.get("equipment", []))
    days_ago_map = _last_done_days_ago(history, rec_date)

    def score(ex: dict) -> float:
        pts = 3.0 * len(set(ex.get("muscle_groups", [])) & target_muscles)

        days_ago = days_ago_map.get(ex["name"].lower())
        if days_ago is None or days_ago > 7:
            pts += 2.0
        elif days_ago <= 1:
            pts -= 4.0
        elif days_ago <= 3:
            pts -= 2.0

        req_eq = set(ex.get("equipment_required", []))
        if req_eq and req_eq.issubset(user_equipment):
            pts += 1.0

        return pts + _hash_tiebreak(seed_key, ex["name"])

    return sorted(eligible, key=score, reverse=True)


def _pad_suggestions(items: list[str | None]) -> list[str | None]:
    padded = list(items[:SUGGESTION_SLOTS])
    while len(padded) < SUGGESTION_SLOTS:
        padded.append(None)
    return padded


def _next_candidate(ranked: list[dict], used: set[str]) -> str | None:
    for ex in ranked:
        if ex["name"] not in used:
            return ex["name"]
    return None


def _build_response(
    rec_date: date,
    daily_mix: list[str],
    suggestions: list[str | None],
    excluded_set: set[str],
    ranked_daily: list[dict],
    ranked_weekly: list[dict],
    by_name: dict[str, dict],
    profile: dict,
) -> dict:
    used = set(daily_mix) | {n for n in suggestions if n is not None} | excluded_set
    discovery = [ex for ex in ranked_daily if ex["name"] not in used]
    weekly_limit = min(len(ranked_weekly), max(1, profile.get("days_per_week", 3)))

    return {
        "date": rec_date.isoformat(),
        "daily_mix": [by_name[n] for n in daily_mix if n in by_name],
        "suggestions": [by_name[n] if n in by_name else None for n in suggestions],
        "discovery": discovery,
        "weekly_mix": ranked_weekly[:weekly_limit],
    }


def _resolve_state(
    user_id: int,
    profile: dict,
    catalog: list[dict],
    history: list[dict],
    rec_date: date,
):
    eligible = filter_eligible_exercises(profile, catalog)
    by_name = {ex["name"]: ex for ex in eligible}

    iso = rec_date.isocalendar()
    daily_seed = f"{user_id}:{rec_date.isoformat()}"
    weekly_seed = f"{user_id}:{iso.year}-W{iso.week}"

    ranked_daily = rank_daily_mix(eligible, profile, history, rec_date, daily_seed)
    ranked_weekly = rank_daily_mix(eligible, profile, history, rec_date, weekly_seed)

    saved = get_daily_recommendation(user_id, rec_date)
    changed = False

    if saved is None:
        excluded_names: list[str] = []
        excluded_set: set[str] = set()
        daily_mix = [ex["name"] for ex in ranked_daily[:DAILY_MIX_SIZE]]
        remaining = [ex["name"] for ex in ranked_daily[DAILY_MIX_SIZE:]]
        suggestions = _pad_suggestions(remaining)
        changed = True
    else:
        excluded_names = list(saved.get("excluded_names") or [])
        excluded_set = set(excluded_names)

        old_daily = list(saved.get("daily_mix") or [])
        daily_mix = [n for n in old_daily if n in by_name and n not in excluded_set]
        if daily_mix != old_daily:
            changed = True

        used_for_daily = set(daily_mix) | excluded_set
        while len(daily_mix) < DAILY_MIX_SIZE:
            candidate = _next_candidate(ranked_daily, used_for_daily)
            if candidate is None:
                break
            daily_mix.append(candidate)
            used_for_daily.add(candidate)
            changed = True

        old_suggestions = _pad_suggestions(list(saved.get("suggestions") or []))
        suggestions: list[str | None] = []
        for name in old_suggestions:
            if name is not None and name in by_name and name not in excluded_set and name not in daily_mix:
                suggestions.append(name)
            else:
                suggestions.append(None)
                if name is not None:
                    changed = True

        used = set(daily_mix) | {n for n in suggestions if n is not None} | excluded_set
        for i in range(SUGGESTION_SLOTS):
            if suggestions[i] is None:
                candidate = _next_candidate(ranked_daily, used)
                if candidate is not None:
                    suggestions[i] = candidate
                    used.add(candidate)
                    changed = True

        if saved.get("suggestions") != suggestions:
            changed = True

    if changed:
        save_daily_recommendation(user_id, rec_date, daily_mix, suggestions, excluded_names)

    return daily_mix, suggestions, excluded_names, excluded_set, ranked_daily, ranked_weekly, by_name


def get_recommendations(
    user_id: int,
    profile: dict,
    catalog: list[dict],
    history: list[dict],
    rec_date: date,
) -> dict:
    (
        daily_mix,
        suggestions,
        _,
        excluded_set,
        ranked_daily,
        ranked_weekly,
        by_name,
    ) = _resolve_state(user_id, profile, catalog, history, rec_date)

    return _build_response(
        rec_date, daily_mix, suggestions, excluded_set, ranked_daily, ranked_weekly, by_name, profile
    )


def replace_suggestion(
    user_id: int,
    slot_index: int,
    profile: dict,
    catalog: list[dict],
    history: list[dict],
    rec_date: date,
) -> dict:
    if not (0 <= slot_index < SUGGESTION_SLOTS):
        raise ValueError("slot_index must be between 0 and 2")

    (
        daily_mix,
        suggestions,
        excluded_names,
        excluded_set,
        ranked_daily,
        ranked_weekly,
        by_name,
    ) = _resolve_state(user_id, profile, catalog, history, rec_date)

    old_name = suggestions[slot_index]
    if old_name is not None and old_name not in excluded_set:
        excluded_names.append(old_name)
        excluded_set.add(old_name)

    used = set(daily_mix) | {n for n in suggestions if n is not None} | excluded_set
    suggestions[slot_index] = _next_candidate(ranked_daily, used)

    save_daily_recommendation(user_id, rec_date, daily_mix, suggestions, excluded_names)

    return _build_response(
        rec_date, daily_mix, suggestions, excluded_set, ranked_daily, ranked_weekly, by_name, profile
    )


def get_todays_workout_view(user_id: int, today: date) -> dict:
    items = get_todays_scheduled_workouts(user_id, today)
    completed_count = sum(1 for item in items if item["completed"])
    return {
        "date": today.isoformat(),
        "total": len(items),
        "completed_count": completed_count,
        "items": items,
    }
