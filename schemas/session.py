from pydantic import BaseModel, ConfigDict, Field


class SessionRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    username: str = Field(min_length=1)

class AuthRequest(BaseModel):
    username: str = Field(min_length=1)
    password:str = Field(min_length=8) 
