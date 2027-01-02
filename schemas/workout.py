from pydantic import BaseModel, ConfigDict, Field, field_validator

from src.exercises import get_exercises


class WorkoutPlanRequest(BaseModel):
    exercise: str
    sets: int = Field(ge=0, le=50, strict=True)
    reps_per_set: int = Field(ge=0, le=50, strict=True)

    @field_validator("exercise")
    def validate_exercise(value: str) -> str:
        if value not in get_exercises():
            raise ValueError(f"Unknown exercise: {value}")
        return value


class LandmarkPoint(BaseModel):
    model_config = ConfigDict(extra="forbid")

    x: float = Field(ge=-1.0, le=2.0)
    y: float = Field(ge=-1.0, le=2.0)
    visibility: float = Field(default=1.0, ge=0.0, le=1.0)


class LandmarkFrame(BaseModel):
    model_config = ConfigDict(extra="forbid")

    landmarks: list[LandmarkPoint] | None = None

    @field_validator("landmarks")
    def validate_count(value: list[LandmarkPoint] | None):
        if value is not None and len(value) != 33:
            raise ValueError("Expected exactly 33 pose landmarks")
        return value
