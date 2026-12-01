import os
import asyncio
import time
import logging

from datetime import datetime
from zoneinfo import ZoneInfo

from dotenv import load_dotenv

from backend.memory.conversation import (
    add_message,
    build_context
)
from backend.core.session import get_loaded_collections
from backend.core.rag import ask_question
from backend.core.provider_fallback import generate_with_gemini_fallback
from backend.core.voice_models import generate_voice_gemini
from backend.core.provider_keys import (
    create_gemini_client,
    create_groq_client,
    create_openai_client,
    create_nvidia_client,
    resolve_provider_keys,
    safe_provider_error,
)
from backend.knowledge.product_context import product_context_for

logger = logging.getLogger(__name__)


# =========================================================
# ENVIRONMENT
# =========================================================

load_dotenv()


# =========================================================
# DEFAULT MODELS
# =========================================================

DEFAULT_MODELS = {
    "gemini": "gemini-3.5-flash",
    "groq": "openai/gpt-oss-120b",
    "openai": "gpt-4o-mini",
    "nvidia": "nvidia/nemotron-3.5-lightning-30b-a3b",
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
    user_id: str | None = None,
    provider_keys: dict | None = None,
    stream_generation=None,
):

    provider = provider.lower().strip()


    logger.info("chat generation selected | provider=%s model=%s", provider, model)


    # =====================================================
    # VALIDATE PROVIDER
    # =====================================================

    supported_providers = {"gemini", "groq", "openai", "nvidia"}


    if provider not in supported_providers:

        raise ValueError(
            f"Unsupported provider: {provider}"
        )

    if provider_keys is None:
        if user_id:
            provider_keys = await resolve_provider_keys(user_id)
        else:
            provider_keys = {
                "gemini": {"api_key": os.getenv("GEMINI_API_KEY"), "personal": False},
                "groq": {"api_key": os.getenv("GROQ_API_KEY"), "personal": False},
            }

    # Use the existing RAG path whenever this session has indexed sources.
    # This also lets a document instruction use the document just uploaded.
    loaded_collections = await get_loaded_collections(session_id, user_id)
    if loaded_collections:
        return await ask_question(
            session_id=session_id,
            question=question,
            provider=provider,
            model=model,
            attachment=attachment,
            voice_mode=voice_mode,
            user_id=user_id,
            provider_keys=provider_keys,
            loaded_collections=loaded_collections,
            stream_generation=stream_generation,
        )


    # =====================================================
    # CONVERSATION HISTORY
    # =====================================================

    history_started = time.perf_counter()
    history = await build_context(
        session_id=session_id,
        user_id=user_id,
        limit=10
    )
    logger.info("chat_timing stage=history_read duration_ms=%.1f", (time.perf_counter() - history_started) * 1000)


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
    product_context = product_context_for(question)
    if product_context:
        final_prompt += "\n\nAXEL product reference (use for questions about AXEL):\n" + product_context


    selected_model = model or DEFAULT_MODELS[provider]
    if stream_generation:
        return stream_generation(final_prompt, rag=False)
    gemini_api_key = (provider_keys.get("gemini") or {}).get("api_key")
    groq_api_key = (provider_keys.get("groq") or {}).get("api_key")
    openai_api_key = (provider_keys.get("openai") or {}).get("api_key")
    nvidia_api_key = (provider_keys.get("nvidia") or {}).get("api_key")
    gemini_client = create_gemini_client(gemini_api_key) if gemini_api_key else None
    groq_client = create_groq_client(groq_api_key) if groq_api_key else None
    openai_client = create_openai_client(openai_api_key) if openai_api_key else None
    nvidia_client = create_nvidia_client(nvidia_api_key) if nvidia_api_key else None

    async def call_gemini():
        if not gemini_client:
            raise RuntimeError("GEMINI_API_KEY is not configured.")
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
        if not gemini_client:
            raise RuntimeError("GEMINI_API_KEY is not configured.")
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
        if not groq_client:
            raise RuntimeError("GROQ_API_KEY is not configured.")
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

    async def call_openai(openai_model):
        if not openai_client:
            raise RuntimeError("Add your OpenAI API key in Settings to use ChatGPT.")
        response = await asyncio.to_thread(
            openai_client.chat.completions.create,
            model=openai_model,
            messages=[{"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": final_prompt}],
        )
        answer = (response.choices[0].message.content or "").strip()
        if not answer:
            raise RuntimeError("OpenAI returned an empty response.")
        return answer

    async def call_nvidia(nvidia_model):
        if not nvidia_client:
            raise RuntimeError("Add your NVIDIA API key in Settings to use NVIDIA.")
        response = await asyncio.to_thread(nvidia_client.chat.completions.create, model=nvidia_model,
            messages=[{"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": final_prompt}])
        answer = (response.choices[0].message.content or "").strip()
        if not answer:
            raise RuntimeError("NVIDIA returned an empty response.")
        return answer

    provider_started = time.perf_counter()
    try:
        if voice_mode and provider == "gemini":
            try:
                answer, _actual_model = await generate_voice_gemini(call_voice_gemini)
            except Exception as error:
                if (provider_keys.get("gemini") or {}).get("personal"):
                    raise safe_provider_error("gemini", error) from None
                raise
        elif provider == "openai":
            try:
                answer = await call_openai(selected_model)
            except Exception as error:
                raise safe_provider_error("openai", error) from None
        elif provider == "nvidia":
            try:
                answer = await call_nvidia(selected_model)
            except Exception as error:
                raise safe_provider_error("nvidia", error) from None
        elif (provider_keys.get(provider) or {}).get("personal"):
            # Personal keys are authoritative: a failure is surfaced to the
            # user rather than routed through a developer key or other provider.
            try:
                answer = await (call_gemini() if provider == "gemini" else call_groq(selected_model))
            except Exception as error:
                raise safe_provider_error(provider, error) from None
        else:
            answer, _final_provider = await generate_with_gemini_fallback(
                primary_provider=provider,
                primary_model=selected_model,
                gemini_call=call_gemini,
                groq_call=call_groq,
                groq_model=DEFAULT_MODELS["groq"],
                secrets=(gemini_api_key or "", groq_api_key or ""),
            )
    finally:
        logger.info("chat_timing stage=provider duration_ms=%.1f", (time.perf_counter() - provider_started) * 1000)
        if gemini_client:
            gemini_client.close()
        if groq_client:
            groq_client.close()
        if openai_client:
            openai_client.close()
        if nvidia_client:
            nvidia_client.close()


    # =====================================================
    # SAVE CONVERSATION MEMORY
    # =====================================================

    await add_message(
        session_id=session_id,
        role="user",
        content=question,
        user_id=user_id,
        attachment=attachment,
    )


    await add_message(
        session_id=session_id,
        role="assistant",
        content=answer,
        user_id=user_id,
    )


    # =====================================================
    # RETURN
    # =====================================================

    return answer
