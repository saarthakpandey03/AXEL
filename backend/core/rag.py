import os
import asyncio
import logging
import time

from datetime import datetime
from zoneinfo import ZoneInfo

from dotenv import load_dotenv

from backend.database.vectorDB import (
    create_vector_db,
    search_all,
)

from backend.services.chunking import create_chunks

from backend.core.session import (
    get_loaded_collections,
)

from backend.memory.conversation import (
    add_message,
    build_context,
)
from backend.core.provider_fallback import generate_with_gemini_fallback
from backend.core.voice_models import generate_voice_gemini
from backend.core.provider_keys import create_gemini_client, create_groq_client, create_openai_client, create_nvidia_client, safe_provider_error
from backend.database.vectorDB import EmbeddingMigrationRequiredError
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
# LAZY GEMINI CLIENT
# =========================================================

_gemini_client = None


def get_gemini_client():

    global _gemini_client

    if _gemini_client is None:

        from google import genai

        api_key = os.getenv(
            "GEMINI_API_KEY"
        )

        if not api_key:

            raise RuntimeError(
                "GEMINI_API_KEY is not configured."
            )

        _gemini_client = genai.Client(
            api_key=api_key
        )

    return _gemini_client


# =========================================================
# LAZY GROQ CLIENT
# =========================================================

_groq_client = None


def get_groq_client():

    global _groq_client

    if _groq_client is None:

        from openai import OpenAI

        api_key = os.getenv(
            "GROQ_API_KEY"
        )

        if not api_key:

            raise RuntimeError(
                "GROQ_API_KEY is not configured."
            )

        _groq_client = OpenAI(
            api_key=api_key,
            base_url="https://api.groq.com/openai/v1"
        )

    return _groq_client


# =========================================================
# RAG PROMPT
# =========================================================

SYSTEM_PROMPT = """
You are AXEL, an intelligent AI assistant.

Use the retrieved knowledge context to answer the
user's question.

Conversation History:
{history}

Retrieved Context:
{context}

Current Question:
{question}

Instructions:

- Answer using the retrieved context.
- Answer in your own words.
- Do not copy the context unnecessarily.
- Keep the answer concise and useful.
- Respond in the same language and script as the user's latest question. For mixed-language questions, respond naturally using the same language mix. Do not translate unless asked.
- If the answer is not available in the context,
  reply exactly: "I don't know."

Current date and time:
{current_datetime}
"""


# =========================================================
# INDEX DOCUMENT
# =========================================================

def index_document(
    text: str,
    collection_name: str,
    session_id: str,
    owner_id: str,
    filename: str = "",
    file_type: str = "",
    gemini_api_key: str | None = None,
):

    if not text or not text.strip():

        raise ValueError(
            "Cannot index empty text."
        )

    if not session_id or not owner_id:
        raise ValueError("Both session and authenticated owner are required to index documents.")


    print(
        f"[AXEL RAG] Indexing "
        f"collection={collection_name}"
    )


    # =====================================================
    # CREATE CHUNKS
    # =====================================================

    chunks = create_chunks(
        text
    )


    if not chunks:

        raise RuntimeError(
            "No chunks were created from the document."
        )


    print(
        f"[AXEL RAG] Created "
        f"{len(chunks)} chunks."
    )


    # =====================================================
    # STORE IN CHROMADB
    #
    # ChromaDB will handle embeddings internally.
    # No SentenceTransformer / Torch required.
    # =====================================================

    index_result = create_vector_db(
        chunks=chunks,
        collection_name=collection_name,
        session_id=session_id,
        owner_id=owner_id,
        filename=filename,
        file_type=file_type,
        gemini_api_key=gemini_api_key,
    )


    print(
        "[AXEL RAG] Document indexed successfully."
    )
    return index_result


# =========================================================
# GENERATE GEMINI RESPONSE
# =========================================================

def generate_with_gemini(
    prompt: str,
    model: str | None = None
):

    gemini_client = (
        get_gemini_client()
    )


    selected_model = (
        model
        or DEFAULT_MODELS["gemini"]
    )


    print(
        f"[AXEL] Gemini RAG request | "
        f"model={selected_model}"
    )


    response = gemini_client.models.generate_content(
        model=selected_model,
        contents=prompt,
    )
    answer = (getattr(response, "text", None) or "").strip()
    if not answer:
        raise RuntimeError("Gemini returned an empty response.")
    return answer


# =========================================================
# GENERATE GROQ RESPONSE
# =========================================================

def generate_with_groq(
    prompt: str,
    model: str | None = None
):

    groq_client = (
        get_groq_client()
    )


    selected_model = (
        model
        or DEFAULT_MODELS["groq"]
    )


    print(
        f"[AXEL] Groq RAG request | "
        f"model={selected_model}"
    )


    response = groq_client.chat.completions.create(
        model=selected_model,
        messages=[{"role": "user", "content": prompt}],
    )
    answer = (response.choices[0].message.content or "").strip()
    if not answer:
        raise RuntimeError("Groq returned an empty response.")
    return answer


# =========================================================
# ASK QUESTION
# =========================================================

async def ask_question(
    session_id: str,
    question: str,
    provider: str = "gemini",
    model: str | None = None,
    attachment: dict | None = None,
    voice_mode: bool = False,
    user_id: str | None = None,
    provider_keys: dict | None = None,
    loaded_collections: list | None = None,
    stream_generation=None,
):

    provider = (
        provider
        .lower()
        .strip()
    )


    # =====================================================
    # VALIDATE PROVIDER
    # =====================================================

    if provider not in {"gemini", "groq", "openai", "nvidia"}:

        raise ValueError(
            f"Unsupported provider: {provider}"
        )

    if provider_keys is None:
        if user_id:
            from backend.core.provider_keys import resolve_provider_keys
            provider_keys = await resolve_provider_keys(user_id)
        else:
            provider_keys = {
                "gemini": {"api_key": os.getenv("GEMINI_API_KEY"), "personal": False},
                "groq": {"api_key": os.getenv("GROQ_API_KEY"), "personal": False},
            }


    # =====================================================
    # LOADED KNOWLEDGE SOURCES
    # =====================================================

    if loaded_collections is None:
        loaded_collections = await get_loaded_collections(session_id, user_id)


    logger.info("RAG sources loaded | count=%s", len(loaded_collections))


    # =====================================================
    # NO RAG SOURCE LOADED
    # =====================================================

    if not loaded_collections:

        return (
            "No Knowledge Source loaded."
        )


    # =====================================================
    # CONVERSATION HISTORY
    # =====================================================

    # =====================================================
    # SEARCH VECTOR DATABASE
    #
    # No local embedding model needed.
    # =====================================================

    try:
        retrieval_started = time.perf_counter()
        history, context = await asyncio.gather(
            build_context(session_id, user_id, limit=10),
            asyncio.to_thread(
                search_all,
                query=question,
                collections=loaded_collections,
                session_id=session_id,
                owner_id=user_id,
                gemini_api_key=(provider_keys.get("gemini") or {}).get("api_key"),
            ),
        )
        logger.info("chat_timing stage=rag_and_history duration_ms=%.1f", (time.perf_counter() - retrieval_started) * 1000)
    except EmbeddingMigrationRequiredError as error:
        return str(error)


    # =====================================================
    # NO RELEVANT CONTEXT
    # =====================================================

    if not context:

        return "I don't know."


    # =====================================================
    # CURRENT INDIA TIME
    # =====================================================

    current_datetime = (
        datetime.now(
            ZoneInfo(
                "Asia/Kolkata"
            )
        )
        .strftime(
            "%A, %d %B %Y, %I:%M %p"
        )
    )


    # =====================================================
    # BUILD FINAL PROMPT
    # =====================================================

    final_prompt = (
        SYSTEM_PROMPT.format(
            history=history,
            context=context,
            question=question,
            current_datetime=current_datetime,
        )
    )
    product_context = product_context_for(question)
    if product_context:
        final_prompt += "\n\nAXEL product reference (use for questions about AXEL):\n" + product_context


    # =====================================================
    # GENERATE RESPONSE
    # =====================================================

    if stream_generation:
        return stream_generation(final_prompt, rag=True)
    selected_model = model or DEFAULT_MODELS[provider]
    gemini_key = (provider_keys.get("gemini") or {}).get("api_key")
    groq_key = (provider_keys.get("groq") or {}).get("api_key")
    nvidia_key = (provider_keys.get("nvidia") or {}).get("api_key")
    openai_key = (provider_keys.get("openai") or {}).get("api_key")
    gemini_client = create_gemini_client(gemini_key) if gemini_key else None
    groq_client = create_groq_client(groq_key) if groq_key else None
    nvidia_client = create_nvidia_client(nvidia_key) if nvidia_key else None
    openai_client = create_openai_client(openai_key) if openai_key else None

    async def call_gemini():
        if not gemini_client:
            raise RuntimeError("Gemini API key is not configured.")
        response = await asyncio.to_thread(
            gemini_client.models.generate_content,
            model=selected_model,
            contents=final_prompt,
        )
        answer = (getattr(response, "text", None) or "").strip()
        if not answer:
            raise RuntimeError("Gemini returned an empty response.")
        return answer

    async def call_groq(groq_model):
        if not groq_client:
            raise RuntimeError("Groq API key is not configured.")
        response = await asyncio.to_thread(
            groq_client.chat.completions.create,
            model=groq_model,
            messages=[{"role": "user", "content": final_prompt}],
        )
        answer = (response.choices[0].message.content or "").strip()
        if not answer:
            raise RuntimeError("Groq returned an empty response.")
        return answer

    async def call_openai(openai_model):
        if not openai_client:
            raise RuntimeError("Add your OpenAI API key in Settings to use ChatGPT.")
        result = await asyncio.to_thread(openai_client.chat.completions.create, model=openai_model,
            messages=[{"role": "system", "content": "You are AXEL, an intelligent and helpful AI assistant."}, {"role": "user", "content": final_prompt}])
        answer = (result.choices[0].message.content or "").strip()
        if not answer:
            raise RuntimeError("OpenAI returned an empty response.")
        return answer

    async def call_nvidia(nvidia_model):
        if not nvidia_client:
            raise RuntimeError("Add your NVIDIA API key in Settings to use NVIDIA.")
        result = await asyncio.to_thread(nvidia_client.chat.completions.create, model=nvidia_model,
            messages=[{"role": "system", "content": "You are AXEL, an intelligent and helpful AI assistant."}, {"role": "user", "content": final_prompt}])
        answer = (result.choices[0].message.content or "").strip()
        if not answer:
            raise RuntimeError("NVIDIA returned an empty response.")
        return answer

    async def call_voice_gemini(voice_model):
        if not gemini_client:
            raise RuntimeError("Gemini API key is not configured.")
        response = await asyncio.to_thread(
            gemini_client.models.generate_content,
            model=voice_model,
            contents=final_prompt,
        )
        answer = (getattr(response, "text", None) or "").strip()
        if not answer:
            raise RuntimeError("Gemini returned an empty response.")
        return answer

    provider_started = time.perf_counter()
    try:
        if voice_mode and provider == "gemini":
            try:
                response, _actual_model = await generate_voice_gemini(call_voice_gemini)
            except Exception as error:
                if (provider_keys.get("gemini") or {}).get("personal"):
                    raise safe_provider_error("gemini", error) from None
                raise
        elif provider == "openai":
            try:
                response = await call_openai(selected_model)
            except Exception as error:
                raise safe_provider_error("openai", error) from None
        elif provider == "nvidia":
            try:
                response = await call_nvidia(selected_model)
            except Exception as error:
                raise safe_provider_error("nvidia", error) from None
        elif (provider_keys.get(provider) or {}).get("personal"):
            # Personal-key failures must be returned to that user rather than
            # silently switching to a developer key or another provider.
            try:
                response = await (call_gemini() if provider == "gemini" else call_groq(selected_model))
            except Exception as error:
                raise safe_provider_error(provider, error) from None
        else:
            response, _final_provider = await generate_with_gemini_fallback(
                primary_provider=provider,
                primary_model=selected_model,
                gemini_call=call_gemini,
                groq_call=call_groq,
                groq_model=DEFAULT_MODELS["groq"],
                secrets=(gemini_key or "", groq_key or ""),
            )
    finally:
        logger.info("chat_timing stage=rag_provider duration_ms=%.1f", (time.perf_counter() - provider_started) * 1000)
        if gemini_client:
            gemini_client.close()
        if groq_client:
            groq_client.close()
        if openai_client:
            openai_client.close()
        if nvidia_client:
            nvidia_client.close()


    # =====================================================
    # SAVE MEMORY
    # =====================================================

    await add_message(
        session_id,
        "user",
        question,
        user_id,
        attachment=attachment,
    )


    await add_message(
        session_id,
        "assistant",
        response,
        user_id,
    )


    return response
