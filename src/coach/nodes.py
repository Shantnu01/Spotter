from .state import CoachState
from typing import Literal

FORM_RULES: dict[str, list[tuple[str, str, str]]] = {
    "Push-ups": [
        ("body_alignment", "Poor Form", "Your body is out of alignment during the push-up."),
        ("hip_status", "SAGGING", "Your hips are sagging during the push-up."),
        ("hip_status", "PIKED UP", "Your hips are too high during the push-up."),
    ],
    "Squats": [
        ("depth_status", "TOO HIGH", "Squat deeper to hit full depth."),
    ],
    "Lunges": [
        ("balance_status", "OFF BALANCE", "Keep your torso upright and balanced during the lunge."),
    ],
    "Reverse lunges": [
        ("balance_status", "OFF BALANCE", "Keep your torso upright and balanced during the lunge."),
    ],
    "Biceps Curls (Dumbbell)": [
        ("shoulder_status", "ELBOW DRIFTING", "Keep your elbows pinned to your sides."),
        ("swing_status", "SWINGING", "Avoid swinging your torso during the curl."),
    ],
    "Bicep curls": [
        ("shoulder_status", "ELBOW DRIFTING", "Keep your elbows pinned to your sides."),
        ("swing_status", "SWINGING", "Avoid swinging your torso during the curl."),
    ],
    "Shoulder Press": [
        ("back_arch_status", "Excessive Arch", "Brace your core and avoid arching your lower back."),
    ],
    "Shoulder press": [
        ("back_arch_status", "Excessive Arch", "Brace your core and avoid arching your lower back."),
    ],
    "Romanian deadlifts": [
        ("hinge_status", "KNEE BEND TOO DEEP", "Hinge at your hips instead of bending your knees too much."),
    ],
    "Glute bridges": [
        ("lockout_status", "LIFT HIPS HIGHER", "Drive your hips all the way up to full lockout."),
    ],
    "Calf raises": [
        ("raise_status", "LOW RAISE", "Rise higher onto your toes for a full calf raise."),
    ],
    "Dumbbell rows": [
        ("pull_status", "PULL HIGHER", "Pull the dumbbell higher toward your hip."),
    ],
    "Tricep extensions": [
        ("elbow_status", "ELBOW FLARING", "Keep your upper arm steady and avoid flaring your elbow."),
    ],
}


def find_form_issue(state: CoachState) -> dict[str, str | None]:
    exercise = state.get("exercise")
    metrics = state.get("metrics", {})

    if metrics.get("pose_detected") is False or metrics.get("body_visible") is False:
        return {"issue": "Step back so your full body is clearly visible in frame."}

    for key, bad_value, message in FORM_RULES.get(exercise, ()):
        if metrics.get(key) == bad_value:
            return {"issue": message}

    if exercise == "Squats":
        back_angle = metrics.get("back_angle")
        if isinstance(back_angle, (int, float)) and back_angle < 120:
            return {"issue": "Keep your chest up and back straighter during the squat."}

    return {"issue": None}

MILESTONE_EVENTS = {
    "workout_started",
    "body_ready",
    "set_completed",
    "workout_completed",
}

COOLDOWN_SECONDS = 15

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

