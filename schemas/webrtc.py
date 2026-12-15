from typing import Literal

from pydantic import BaseModel


class WebRTCOfferRequest(BaseModel):
    sdp: str
    type: Literal["offer"]
