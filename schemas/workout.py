from pydantic import BaseModel, Field, field_validator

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
