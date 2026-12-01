"""The only model IDs accepted for interactive AXEL chat."""

from fastapi import HTTPException

GEMINI_CHAT_MODELS = {
    "gemini-3.1-flash-lite": {
        "name": "Flash-Lite 3.1",
        "category": "Fast",
        "description": "Fast, efficient responses for everyday questions.",
    },
    "gemini-3.5-flash-lite": {
        "name": "Flash-Lite 3.5",
        "category": "Balanced",
        "description": "Lightweight responses with balanced quality.",
    },
    "gemini-2.5-flash-lite": {
        "name": "Flash 3.8",
        "category": "Advanced",
        "description": "Fast general-purpose Flash model.",
    },
}

DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite"
DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"
DEFAULT_OPENAI_MODEL = "gpt-4o-mini"
DEFAULT_NVIDIA_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b"


def validate_chat_model(provider: str, model: str | None) -> str:
    provider = provider.lower().strip()
    if provider == "gemini":
        selected = model or DEFAULT_GEMINI_MODEL
        if selected not in GEMINI_CHAT_MODELS:
            raise HTTPException(
                status_code=400,
                detail="This Gemini model is not available in AXEL. Choose a listed model.",
            )
        return selected
    if provider == "groq":
        if model and model != DEFAULT_GROQ_MODEL:
            raise HTTPException(status_code=400, detail="This Groq model is not available in AXEL.")
        return DEFAULT_GROQ_MODEL
    if provider == "openai":
        selected = model or DEFAULT_OPENAI_MODEL
        if selected != DEFAULT_OPENAI_MODEL:
            raise HTTPException(status_code=400, detail="This ChatGPT model is not available in AXEL.")
        return DEFAULT_OPENAI_MODEL
    if provider == "nvidia":
        selected = model or DEFAULT_NVIDIA_MODEL
        if selected != DEFAULT_NVIDIA_MODEL:
            raise HTTPException(status_code=400, detail="This NVIDIA model is not available in AXEL.")
        return DEFAULT_NVIDIA_MODEL
    raise HTTPException(status_code=400, detail="Unsupported provider.")
