from pydantic import BaseModel, ConfigDict, Field, field_validator


class FitnessProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    goals: list[str] = Field(min_length=1, max_length=10)
    days_per_week: int = Field(ge=1, le=7, strict=True)
    minutes_per_session: int = Field(ge=10, le=180, strict=True)
    equipment: list[str] = Field(default_factory=list, max_length=20)
    restrictions: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("goals", "equipment", "restrictions")
    @classmethod
    def normalize(cls, values: list[str]) -> list[str]:
        cleaned = []
        for item in values:
            text = item.strip().lower()
            if not text:
                raise ValueError("Items cannot be empty.")
            cleaned.append(text)
        return cleaned