from .state import CoachState
from typing import Literal

def find_form_issue(state: CoachState) -> dict[str, str | None]:
    exercise = state.get("exercise")
    metrics = state.get("metrics", {})

    if exercise == "Push-ups":
        body_alignment = metrics.get("body_alignment")
        hip_status = metrics.get("hip_status")

        if body_alignment == "Poor Form":
            return {"issue": "Your body is out of alignment during the push-up."}

        if hip_status == "SAGGING":
            return {"issue": "Your hips are sagging during the push-up."}

        if hip_status == "PIKED UP":
            return {"issue": "Your hips are too high during the push-up."}

    return {"issue": None}

MILESTONE_EVENTS = {
    "workout_started",
    "set_completed",
    "workout_completed",
}

COOLDOWN_SECONDS=5

def decide_whether_to_speak(state:CoachState)->dict[str,bool]:
    if state["event_type"] in MILESTONE_EVENTS:
        return {"should_speak":True}

    if not state.get("issue"):
        return {"should_speak":False}

    last_spoken_at=state["last_spoken_at"]
    cooldown_passed = (
        last_spoken_at is None
        or state["now"] - last_spoken_at >= COOLDOWN_SECONDS
    )

    return {"should_speak":cooldown_passed}


def route_feedback(state:CoachState)->Literal["speak","skip"]:
    return "speak" if state["should_speak"] else "skip"

