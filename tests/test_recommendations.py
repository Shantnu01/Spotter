from datetime import date
from unittest.mock import patch

import pytest

from src.recommendations import (
    get_recommendations,
    get_todays_workout_view,
    rank_daily_mix,
    replace_suggestion,
)

CATALOG = [
    {"name": "Squats", "muscle_groups": ["quads", "glutes"], "equipment_required": [], "contraindications": ["knee_pain"], "difficulty": "beginner"},
    {"name": "Reverse lunges", "muscle_groups": ["quads", "glutes"], "equipment_required": [], "contraindications": ["knee_pain"], "difficulty": "beginner"},
    {"name": "Glute bridges", "muscle_groups": ["glutes"], "equipment_required": [], "contraindications": [], "difficulty": "beginner"},
    {"name": "Calf raises", "muscle_groups": ["calves"], "equipment_required": [], "contraindications": [], "difficulty": "beginner"},
    {"name": "Push-ups", "muscle_groups": ["chest", "triceps"], "equipment_required": [], "contraindications": ["wrist_pain"], "difficulty": "beginner"},
    {"name": "Plank", "muscle_groups": ["core"], "equipment_required": [], "contraindications": ["wrist_pain"], "difficulty": "beginner"},
    {"name": "Crunches", "muscle_groups": ["core"], "equipment_required": [], "contraindications": ["neck_pain"], "difficulty": "beginner"},
]

TODAY = date(2027, 1, 1)


def _fake_store():
    data: dict[tuple[int, date], dict] = {}

    def get_fn(user_id, rec_date):
        row = data.get((user_id, rec_date))
        return {k: list(v) if isinstance(v, list) else v for k, v in row.items()} if row else None

    def save_fn(user_id, rec_date, daily_mix, suggestions, excluded_names):
        row = {
            "user_id": user_id,
            "rec_date": rec_date,
            "daily_mix": list(daily_mix),
            "suggestions": list(suggestions),
            "excluded_names": list(excluded_names),
        }
        data[(user_id, rec_date)] = row
        return row

    return get_fn, save_fn


def test_eligibility_before_ranking():
    get_fn, save_fn = _fake_store()
    profile = {"goals": ["legs"], "days_per_week": 3, "equipment": [], "restrictions": ["knee_pain"]}

    with (
        patch("src.recommendations.get_daily_recommendation", side_effect=get_fn),
        patch("src.recommendations.save_daily_recommendation", side_effect=save_fn),
    ):
        res = get_recommendations(1, profile, CATALOG, [], TODAY)

    all_names = (
        [e["name"] for e in res["daily_mix"]]
        + [e["name"] for e in res["suggestions"] if e is not None]
        + [e["name"] for e in res["discovery"]]
        + [e["name"] for e in res["weekly_mix"]]
    )
    assert "Squats" not in all_names
    assert "Reverse lunges" not in all_names


def test_recency_decay_penalizes_yesterday():
    profile = {"goals": ["core"], "equipment": [], "restrictions": []}
    eligible = [
        {"name": "Plank", "muscle_groups": ["core"], "equipment_required": [], "contraindications": []},
        {"name": "Crunches", "muscle_groups": ["core"], "equipment_required": [], "contraindications": []},
    ]
    history = [{"exercise": "Plank", "date": "2026-12-31"}]
    ranked = rank_daily_mix(eligible, profile, history, TODAY, "1:2027-01-01")
    assert ranked[0]["name"] == "Crunches"


def test_refresh_stability():
    get_fn, save_fn = _fake_store()
    profile = {"goals": ["strength"], "days_per_week": 3, "equipment": [], "restrictions": []}

    with (
        patch("src.recommendations.get_daily_recommendation", side_effect=get_fn),
        patch("src.recommendations.save_daily_recommendation", side_effect=save_fn),
    ):
        first = get_recommendations(1, profile, CATALOG, [], TODAY)
        second = get_recommendations(1, profile, CATALOG, [], TODAY)

    assert [e["name"] for e in first["daily_mix"]] == [e["name"] for e in second["daily_mix"]]
    assert [e["name"] if e else None for e in first["suggestions"]] == [
        e["name"] if e else None for e in second["suggestions"]
    ]


def test_single_slot_replacement():
    get_fn, save_fn = _fake_store()
    profile = {"goals": ["strength"], "days_per_week": 3, "equipment": [], "restrictions": []}

    with (
        patch("src.recommendations.get_daily_recommendation", side_effect=get_fn),
        patch("src.recommendations.save_daily_recommendation", side_effect=save_fn),
    ):
        before = get_recommendations(1, profile, CATALOG, [], TODAY)
        old_slots = [e["name"] if e else None for e in before["suggestions"]]

        after = replace_suggestion(1, 1, profile, CATALOG, [], TODAY)
        new_slots = [e["name"] if e else None for e in after["suggestions"]]

    assert new_slots[0] == old_slots[0]
    assert new_slots[2] == old_slots[2]
    assert new_slots[1] != old_slots[1]


def test_exhausted_slot_returns_none():
    get_fn, save_fn = _fake_store()
    profile = {"goals": ["glutes"], "days_per_week": 3, "equipment": [], "restrictions": ["knee_pain", "wrist_pain", "neck_pain"]}
    # Only Glute bridges and Calf raises are eligible (2 total < DAILY_MIX_SIZE 3)

    with (
        patch("src.recommendations.get_daily_recommendation", side_effect=get_fn),
        patch("src.recommendations.save_daily_recommendation", side_effect=save_fn),
    ):
        res = get_recommendations(1, profile, CATALOG, [], TODAY)
        assert res["suggestions"] == [None, None, None]

        after = replace_suggestion(1, 0, profile, CATALOG, [], TODAY)
        assert after["suggestions"][0] is None


def test_invalid_slot_raises():
    profile = {"goals": ["strength"], "equipment": [], "restrictions": []}
    with pytest.raises(ValueError):
        replace_suggestion(1, 5, profile, CATALOG, [], TODAY)


def test_restriction_update_evicts_conflicting_item():
    get_fn, save_fn = _fake_store()
    profile = {"goals": ["legs"], "days_per_week": 3, "equipment": [], "restrictions": []}

    with (
        patch("src.recommendations.get_daily_recommendation", side_effect=get_fn),
        patch("src.recommendations.save_daily_recommendation", side_effect=save_fn),
    ):
        get_recommendations(1, profile, CATALOG, [], TODAY)

        restricted_profile = {**profile, "restrictions": ["knee_pain"]}
        after = get_recommendations(1, restricted_profile, CATALOG, [], TODAY)

    names = [e["name"] for e in after["daily_mix"]] + [
        e["name"] for e in after["suggestions"] if e is not None
    ]
    assert "Squats" not in names
    assert "Reverse lunges" not in names


def test_todays_workout_view_summary():
    fake_items = [
        {"scheduled_id": 1, "enrollment_id": 1, "plan_name": "Biceps", "day_number": 2, "exercise": "Bicep curls", "sets": 3, "reps": 12, "completed": False},
        {"scheduled_id": 2, "enrollment_id": 2, "plan_name": "Chest", "day_number": 10, "exercise": "Push-ups", "sets": 4, "reps": 15, "completed": True},
    ]
    with patch("src.recommendations.get_todays_scheduled_workouts", return_value=fake_items):
        view = get_todays_workout_view(1, TODAY)

    assert view["date"] == "2027-01-01"
    assert view["total"] == 2
    assert view["completed_count"] == 1
    assert len(view["items"]) == 2
