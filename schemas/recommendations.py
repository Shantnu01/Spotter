from typing import Literal

from pydantic import BaseModel, ConfigDict


class RecommendationActionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    action: Literal["complete", "dismiss"]
