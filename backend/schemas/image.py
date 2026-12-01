from pydantic import BaseModel


class ImageGenerationRequest(BaseModel):

    prompt: str

    aspect_ratio: str = "1:1"

    image_size: str = "1K"

    provider: str = "nvidia"

    user_message_id: str | None = None

    assistant_message_id: str | None = None
