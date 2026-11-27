import os
import asyncio
import time

from datetime import datetime
from zoneinfo import ZoneInfo

from dotenv import load_dotenv
from google import genai
from google.genai import types
from openai import OpenAI

from backend.memory.conversation import (
    add_message,
    build_context
)
from backend.core.session import get_loaded_collections
from backend.core.rag import ask_question
from backend.core.provider_fallback import generate_with_gemini_fallback
from backend.core.voice_models import generate_voice_gemini


# =========================================================
# ENVIRONMENT
# =========================================================

load_dotenv()


# =========================================================
# API KEYS
# =========================================================

gemini_api_key = os.getenv("GEMINI_API_KEY")
groq_api_key = os.getenv("GROQ_API_KEY")


if not gemini_api_key:
    print("[WARNING] GEMINI_API_KEY is not configured.")


if not groq_api_key:
    print("[WARNING] GROQ_API_KEY is not configured.")


# =========================================================
# API CLIENTS
# =========================================================

gemini_client = None
groq_client = None


if gemini_api_key:

    gemini_client = genai.Client(
        api_key=gemini_api_key,
        http_options=types.HttpOptions(
            timeout=90_000,
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    )


if groq_api_key:

    groq_client = OpenAI(
        api_key=groq_api_key,
        base_url="https://api.groq.com/openai/v1"
    )


# =========================================================
# DEFAULT MODELS
# =========================================================

DEFAULT_MODELS = {
    "gemini": "gemini-3.5-flash",
    "groq": "openai/gpt-oss-120b",
}


# =========================================================
# SYSTEM PROMPT
# =========================================================

SYSTEM_PROMPT = """
You are AXEL, an intelligent AI assistant.

AXEL was created and is owned by Saarthak Pandey.
If anyone asks who created you, who owns you, who is your developer, or similar questions about your creator or owner, answer that Saarthak Pandey is your creator and owner.

Current date and time:
{current_datetime}

Use the previous conversation only when it is relevant.
If the current question is unrelated, answer it independently.
Respond in the same language and script as the user's latest message. For mixed-language messages, respond naturally using the same language mix. Do not translate unless asked.

IMPORTANT:

- You have been given the current date and time above.
- If the user asks for the current time, use that exact time.
- If the user asks for today's date, use the current date above.
- Never say that you don't have access to the current time.
- Never write placeholders such as [current time], [date], or [time].

Conversation History:
{history}

Current Question:
{question}

Answer:
"""


# =========================================================
# CHAT
# =========================================================

async def chat(
    session_id: str,
    question: str,
    provider: str = "gemini",
    model: str | None = None,
    attachment: dict | None = None,
    voice_mode: bool = False,
):

    provider = provider.lower().strip()


    print("\n========== CHAT DEBUG ==========")
    print("session_id:", session_id)
    print("provider:", provider)
    print("model:", model)
    print("question:", question)
    print("================================\n")


    # =====================================================
    # VALIDATE PROVIDER
    # =====================================================

    supported_providers = {
        "gemini",
        "groq"
    }


    if provider not in supported_providers:

        raise ValueError(
            f"Unsupported provider: {provider}"
        )

    # Use the existing RAG path whenever this session has indexed sources.
    # This also lets a document instruction use the document just uploaded.
    if await get_loaded_collections(session_id):
        return await ask_question(
            session_id=session_id,
            question=question,
            provider=provider,
            model=model,
            attachment=attachment,
            voice_mode=voice_mode,
        )


    # =====================================================
    # CONVERSATION HISTORY
    # =====================================================

    history = await build_context(
        session_id=session_id,
        limit=10
    )


    # =====================================================
    # CURRENT INDIA TIME
    # =====================================================

    current_datetime = datetime.now(
        ZoneInfo("Asia/Kolkata")
    ).strftime(
        "%A, %d %B %Y, %I:%M %p"
    )


    # =====================================================
    # BUILD PROMPT
    # =====================================================

    final_prompt = SYSTEM_PROMPT.format(
        history=history,
        question=question,
        current_datetime=current_datetime
    )


    selected_model = model or DEFAULT_MODELS[provider]
    if provider == "gemini" and gemini_client is None:
        raise RuntimeError("GEMINI_API_KEY is not configured.")
    if provider == "groq" and groq_client is None:
        raise RuntimeError("GROQ_API_KEY is not configured.")

    async def call_gemini():
        started = time.monotonic()
        print(f"[AXEL] Gemini request started | model={selected_model}")
        response = await asyncio.to_thread(
            gemini_client.models.generate_content,
            model=selected_model,
            contents=final_prompt,
        )
        answer = (getattr(response, "text", None) or "").strip()
        if not answer:
            raise RuntimeError("Gemini returned an empty response.")
        print(
            "[AXEL] Gemini request completed | "
            f"duration_seconds={time.monotonic() - started:.2f} "
            f"response_characters={len(answer)}"
        )
        return answer

    async def call_voice_gemini(voice_model):
        response = await asyncio.to_thread(
            gemini_client.models.generate_content,
            model=voice_model,
            contents=final_prompt,
        )
        answer = (getattr(response, "text", None) or "").strip()
        if not answer:
            raise RuntimeError("Gemini returned an empty response.")
        return answer

    async def call_groq(groq_model):
        response = await asyncio.to_thread(
            groq_client.chat.completions.create,
            model=groq_model,
            messages=[
                {"role": "system", "content": "You are AXEL, an intelligent and helpful AI assistant."},
                {"role": "user", "content": final_prompt},
            ],
        )
        answer = (response.choices[0].message.content or "").strip()
        if not answer:
            raise RuntimeError("Groq returned an empty response.")
        return answer

    if voice_mode and provider == "gemini":
        answer, _actual_model = await generate_voice_gemini(call_voice_gemini)
    else:
        answer, _final_provider = await generate_with_gemini_fallback(
        primary_provider=provider,
        primary_model=selected_model,
        gemini_call=call_gemini,
        groq_call=call_groq,
        groq_model=DEFAULT_MODELS["groq"],
        secrets=(gemini_api_key or "", groq_api_key or ""),
        )


    # =====================================================
    # SAVE CONVERSATION MEMORY
    # =====================================================

    await add_message(
        session_id=session_id,
        role="user",
        content=question,
        attachment=attachment,
    )


    await add_message(
        session_id=session_id,
        role="assistant",
        content=answer
    )


    # =====================================================
    # RETURN
    # =====================================================

    return answer
