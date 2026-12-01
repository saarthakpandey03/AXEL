from pydantic import BaseModel


class GeminiModelPreference(BaseModel):
    model: str
