"""Vision analysis using Gemini first and a vision-capable Groq fallback."""

import asyncio
import base64
import io
import logging
import os

from PIL import Image

from backend.core.provider_fallback import generate_with_gemini_fallback
from backend.core.provider_keys import create_gemini_client, create_groq_client, safe_provider_error

logger = logging.getLogger(__name__)

VISION_GROQ_MODEL = "qwen/qwen3.8-27b"
SYSTEM_PROMPT = """You are AXEL Vision. Answer the user's request about the attached image. Describe only details supported by the image. Read visible text accurately, explain diagrams or charts when requested, and state when something is unclear."""

def _image_bytes(image_path: str):
    try:
        with Image.open(image_path) as image:
            image.seek(0)  # GIFs use their first representative frame.
            image_format = image.format
            frame = image.convert("RGB") if image.format == "GIF" else image.copy()
            frame.thumbnail((2560, 2560))
            output = io.BytesIO()
            frame.save(output, format="PNG" if image_format == "GIF" else image_format)
            if len(output.getvalue()) > 18 * 1024 * 1024:
                output = io.BytesIO()
                frame.convert("RGB").save(output, format="JPEG", quality=85, optimize=True)
                mime = "image/jpeg"
            else:
                mime = "image/png" if image_format == "GIF" else Image.MIME.get(image_format, "image/jpeg")
            return output.getvalue(), mime
    except Exception as error:
        raise ValueError("The uploaded image is invalid or corrupted.") from error


async def generate_caption(
    image_path: str,
    provider: str = "gemini",
    model: str | None = None,
    instruction: str = "Describe this image.",
    provider_keys: dict | None = None,
):
    provider = provider.lower().strip()
    image_data, mime_type = await asyncio.to_thread(_image_bytes, image_path)
    prompt = f"{SYSTEM_PROMPT}\n\nUser request: {instruction.strip() or 'Describe this image.'}"
    provider_keys = provider_keys or {
        "gemini": {"api_key": os.getenv("GEMINI_API_KEY"), "personal": False},
        "groq": {"api_key": os.getenv("GROQ_API_KEY"), "personal": False},
    }
    gemini_entry = provider_keys.get("gemini") or {}
    groq_entry = provider_keys.get("groq") or {}
    gemini_key = gemini_entry.get("api_key") or ""
    groq_key = groq_entry.get("api_key") or ""
    gemini_client = create_gemini_client(gemini_key) if gemini_key else None
    groq_client = create_groq_client(groq_key) if groq_key else None

    async def call_gemini():
        if not gemini_client:
            raise RuntimeError("Gemini API key is not configured.")
        response = await asyncio.to_thread(
            gemini_client.models.generate_content,
            model=model or "gemini-3.5-flash",
            contents=[prompt, {"inline_data": {"mime_type": mime_type, "data": image_data}}],
        )
        answer = (getattr(response, "text", None) or "").strip()
        if not answer:
            raise RuntimeError("Gemini returned no image analysis.")
        return answer

    async def call_groq(groq_model: str):
        if not groq_client:
            raise RuntimeError("Groq API key is not configured.")
        data_url = f"data:{mime_type};base64,{base64.b64encode(image_data).decode('ascii')}"
        response = await asyncio.to_thread(
            groq_client.chat.completions.create,
            model=groq_model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": [
                    {"type": "text", "text": instruction.strip() or "Describe this image."},
                    {"type": "image_url", "image_url": {"url": data_url}},
                ]},
            ],
        )
        answer = (response.choices[0].message.content or "").strip()
        if not answer:
            raise RuntimeError("Groq returned no image analysis.")
        return answer

    # GPT-OSS is text-only. Image requests made with Groq use the configured
    # vision model, and Gemini failures fall back to that same compatible model.
    primary_model = model or "gemini-3.5-flash"
    if provider == "groq":
        if model and model != VISION_GROQ_MODEL:
            logger.info(
                "Groq image request uses vision-capable model %s instead of selected text model %s.",
                VISION_GROQ_MODEL,
                model,
            )
        primary_model = VISION_GROQ_MODEL
    try:
        if (provider_keys.get(provider) or {}).get("personal"):
            try:
                result = await (call_gemini() if provider == "gemini" else call_groq(primary_model))
            except Exception as error:
                raise safe_provider_error(provider, error) from None
        else:
            result, _provider = await generate_with_gemini_fallback(
                primary_provider=provider,
                primary_model=primary_model,
                gemini_call=call_gemini,
                groq_call=call_groq,
                groq_model=VISION_GROQ_MODEL,
                secrets=(gemini_key, groq_key),
            )
        return result
    finally:
        if gemini_client:
            gemini_client.close()
        if groq_client:
            groq_client.close()
