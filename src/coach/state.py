from typing import NotRequired, TypedDict



class CoachState(TypedDict):
    event_type: str
    exercise: str
    metrics: dict[str, object]

    issue: NotRequired[str|None]
    should_speak: NotRequired[bool]
    feedback_text: NotRequired[str]
    audio_bytes: NotRequired[bytes]
    now:float
    last_spoken_at:float | None