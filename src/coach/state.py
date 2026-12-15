from typing import NotRequired, TypedDict



class CoachState(TypedDict):
    event_type: str
    exercise: str
    metrics: dict[str, object]

    issue: NotRequired[str]
    should_speak: NotRequired[bool]
    feedback_text: NotRequired[str]
    audio_bytes: NotRequired[bytes]