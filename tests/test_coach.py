from unittest.mock import patch

import pytest

from src.coach.nodes import find_form_issue
from src.coach.runner import _last_spoken_at, run_coach_event

ISSUE_METRICS = {"body_alignment": "Straight", "hip_status": "SAGGING"}


@pytest.fixture(autouse=True)
def clear_sessions():
    _last_spoken_at.clear()


def _fake_tts(mock_tts):
    mock_tts.return_value.write_to_fp.side_effect = lambda buf: buf.write(b"fake-mp3")


def test_cooldown_and_milestone():
    with (
        patch("langchain_core.runnables.base.RunnableSequence.invoke", return_value="Keep hips up."),
        patch("src.coach.graph.gTTS") as mock_tts,
    ):
        _fake_tts(mock_tts)

        first = run_coach_event("s1", "frame_metrics", "Push-ups", ISSUE_METRICS, now=10.0)
        assert first["should_speak"] is True

        during_cooldown = run_coach_event("s1", "frame_metrics", "Push-ups", ISSUE_METRICS, now=12.0)
        assert during_cooldown["should_speak"] is False

        after_cooldown = run_coach_event("s1", "frame_metrics", "Push-ups", ISSUE_METRICS, now=16.0)
        assert after_cooldown["should_speak"] is True

        milestone = run_coach_event("s1", "set_completed", "Push-ups", {}, now=17.0)
        assert milestone["should_speak"] is True


def test_session_isolation():
    with (
        patch("langchain_core.runnables.base.RunnableSequence.invoke", return_value="Keep hips up."),
        patch("src.coach.graph.gTTS") as mock_tts,
    ):
        _fake_tts(mock_tts)

        res_a = run_coach_event("user-a", "frame_metrics", "Push-ups", ISSUE_METRICS, now=10.0)
        res_b = run_coach_event("user-b", "frame_metrics", "Push-ups", ISSUE_METRICS, now=12.0)

        assert res_a["should_speak"] is True
        assert res_b["should_speak"] is True


def test_groq_failure_fallback():
    with (
        patch("langchain_core.runnables.base.RunnableSequence.invoke", side_effect=RuntimeError("Groq down")),
        patch("src.coach.graph.gTTS") as mock_tts,
    ):
        _fake_tts(mock_tts)

        res = run_coach_event("s1", "frame_metrics", "Push-ups", ISSUE_METRICS, now=10.0)

        assert res["should_speak"] is True
        assert res["feedback_text"] == "Your hips are sagging during the push-up."
        assert res["audio_bytes"] == b"fake-mp3"


def test_gtts_failure_fallback():
    with (
        patch("langchain_core.runnables.base.RunnableSequence.invoke", return_value="Keep hips up."),
        patch("src.coach.graph.gTTS", side_effect=RuntimeError("TTS down")),
    ):
        res = run_coach_event("s1", "frame_metrics", "Push-ups", ISSUE_METRICS, now=10.0)

        assert res["should_speak"] is True
        assert res["feedback_text"] == "Keep hips up."
        assert res["audio_bytes"] == b""


def test_workout_completed_clears_session():
    with (
        patch("langchain_core.runnables.base.RunnableSequence.invoke", return_value="Great job!"),
        patch("src.coach.graph.gTTS") as mock_tts,
    ):
        _fake_tts(mock_tts)

        run_coach_event("user-a", "frame_metrics", "Push-ups", ISSUE_METRICS, now=10.0)
        assert "user-a" in _last_spoken_at

        run_coach_event("user-a", "workout_completed", "Push-ups", {}, now=12.0)
        assert "user-a" not in _last_spoken_at


@pytest.mark.parametrize(
    ("exercise", "metrics", "has_issue"),
    [
        ("Squats", {"depth_status": "TOO HIGH", "back_angle": 150}, True),
        ("Squats", {"depth_status": "GOOD DEPTH", "back_angle": 100}, True),
        ("Squats", {"depth_status": "GOOD DEPTH", "back_angle": 150}, False),
        ("Lunges", {"balance_status": "OFF BALANCE"}, True),
        ("Reverse lunges", {"balance_status": "OFF BALANCE"}, True),
        ("Biceps Curls (Dumbbell)", {"shoulder_status": "ELBOW DRIFTING"}, True),
        ("Biceps Curls (Dumbbell)", {"swing_status": "SWINGING"}, True),
        ("Shoulder Press", {"back_arch_status": "Excessive Arch"}, True),
        ("Romanian deadlifts", {"hinge_status": "KNEE BEND TOO DEEP"}, True),
        ("Glute bridges", {"lockout_status": "LIFT HIPS HIGHER"}, True),
        ("Calf raises", {"raise_status": "LOW RAISE"}, True),
        ("Dumbbell rows", {"pull_status": "PULL HIGHER"}, True),
        ("Tricep extensions", {"elbow_status": "ELBOW FLARING"}, True),
    ],
)
def test_find_form_issue_other_exercises(exercise, metrics, has_issue):
    res = find_form_issue({"exercise": exercise, "metrics": metrics})
    if has_issue:
        assert res["issue"] is not None
    else:
        assert res["issue"] is None
