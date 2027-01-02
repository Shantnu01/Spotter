from datetime import date
from pydantic import BaseModel, ConfigDict, Field


class PlanExercise(BaseModel):
    model_config = ConfigDict(extra="forbid")
    exercise_name: str = Field(min_length=1, max_length=64)
    sets: int = Field(ge=1, le=20)
    reps: int = Field(ge=1, le=100)


class PlanDay(BaseModel):
    model_config = ConfigDict(extra="forbid")
    day_offset: int = Field(ge=0, le=365)
    exercises: list[PlanExercise] = Field(min_length=1, max_length=15)


class WorkoutPlanDraft(BaseModel):
    model_config = ConfigDict(extra="forbid")
    plan_name: str = Field(min_length=1, max_length=80)
    start_date: date
    days: list[PlanDay] = Field(min_length=1, max_length=30)


class AssistantChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message: str = Field(min_length=1, max_length=500)


class AssistantApprovalRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    thread_id: str = Field(min_length=1, max_length=128)
    approved: bool