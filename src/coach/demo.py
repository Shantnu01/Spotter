from .graph import coach_graph
from .nodes import find_form_issue, decide_whether_to_speak


# sagging = find_form_issue({
#     "exercise": "Push-ups",
#     "metrics": {"body_alignment": "Straight", "hip_status": "SAGGING"},
# })

# normal = find_form_issue({
#     "exercise": "Push-ups",
#     "metrics": {"body_alignment": "Straight"},
# })

# empty_metrics = find_form_issue({
#     "exercise": "Push-ups",
#     "metrics": {},
# })

# print("Sagging:", sagging)
# print("Normal:", normal)
# print("Empty metrics:", empty_metrics)


s={
  "event_type":"workout_completed",
}

e= decide_whether_to_speak(s)
print(e)


def run_demo() -> None:
    cases = [
        (
            "Milestone event",
            {
                "event_type": "workout_completed",
                "exercise": "Push-ups",
                "metrics": {},
                "now": 10.0,
                "last_spoken_at": 9.0,
            },
        ),
        (
            "Form issue (first cue)",
            {
                "event_type": "frame_metrics",
                "exercise": "Push-ups",
                "metrics": {"body_alignment": "Straight", "hip_status": "SAGGING"},
                "now": 10.0,
                "last_spoken_at": None,
            },
        ),
        (
            "Form issue (cooldown active)",
            {
                "event_type": "frame_metrics",
                "exercise": "Push-ups",
                "metrics": {"body_alignment": "Straight", "hip_status": "SAGGING"},
                "now": 12.0,
                "last_spoken_at": 10.0,
            },
        ),
        (
            "Form issue (cooldown passed)",
            {
                "event_type": "frame_metrics",
                "exercise": "Push-ups",
                "metrics": {"body_alignment": "Straight", "hip_status": "PIKED UP"},
                "now": 16.0,
                "last_spoken_at": 10.0,
            },
        ),
        (
            "Normal form",
            {
                "event_type": "frame_metrics",
                "exercise": "Push-ups",
                "metrics": {"body_alignment": "Straight", "hip_status": "LEVEL"},
                "now": 20.0,
                "last_spoken_at": None,
            },
        ),
    ]

    for label, payload in cases:
        result = coach_graph.invoke(payload)
        print(f"\n[{label}]")
        print("  issue:", result.get("issue"))
        print("  should_speak:", result.get("should_speak"))
        print("  feedback_text:", result.get("feedback_text"))
        print("  audio_bytes:", len(result["audio_bytes"]) if "audio_bytes" in result else None)


if __name__ == "__main__":
    run_demo()