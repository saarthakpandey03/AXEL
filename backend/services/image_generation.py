"""Gemini image generation and editing helpers."""
import io
from google import genai
from google.genai import types

IMAGE_MODEL = "gemini-3.1-flash-image"


def generate_image_bytes(api_key: str, prompt: str, aspect_ratio: str = "1:1", image_size: str = "1K", source_image: bytes | None = None, mime_type: str = "image/png") -> bytes:
    if not api_key:
        raise ValueError("IMAGE_PROVIDER_KEY_MISSING")
    if not prompt or not prompt.strip():
        raise ValueError("Image instructions cannot be empty.")
    allowed_ratios = {"1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9"}
    allowed_sizes = {"512", "1K", "2K", "4K"}
    config = types.GenerateContentConfig(response_modalities=["IMAGE"], image_config=types.ImageConfig(
        aspect_ratio=aspect_ratio if aspect_ratio in allowed_ratios else "1:1",
        image_size=image_size if image_size in allowed_sizes else "1K"))
    contents = [prompt.strip()]
    if source_image:
        contents.append(types.Part.from_bytes(data=source_image, mime_type=mime_type))
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=120_000))
    try:
        response = client.models.generate_content(model=IMAGE_MODEL, contents=contents, config=config)
        for part in response.parts:
            if part.inline_data:
                image = part.as_image()
                output = io.BytesIO()
                image.save(output, format="PNG")
                return output.getvalue()
        raise RuntimeError("The image provider returned no image.")
    finally:
        client.close()
