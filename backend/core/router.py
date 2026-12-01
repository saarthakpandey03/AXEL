from backend.core.classifier import detect_input_type
from backend.core.chat import chat
from backend.core.provider_keys import resolve_provider_keys
import os


async def process_message(
    session_id: str,
    message: str,
    provider: str = "gemini",
    model: str | None = None,
    voice_mode: bool = False,
    user_id: str | None = None,
    provider_keys: dict | None = None,
):
    if provider_keys is None:
        provider_keys = await resolve_provider_keys(user_id) if user_id else {
            "gemini": {"api_key": os.getenv("GEMINI_API_KEY"), "personal": False},
            "groq": {"api_key": os.getenv("GROQ_API_KEY"), "personal": False},
            "openai": {"api_key": os.getenv("OPENAI_API_KEY"), "personal": False},
            "nvidia": {"api_key": os.getenv("NVIDIA_API_KEY"), "personal": False},
        }

    input_type = detect_input_type(message)


    # Request content is private; keep diagnostic logging to non-sensitive
    # routing metadata only.


    # =====================================================
    # KNOWLEDGE INGESTION
    # =====================================================

    if input_type == "youtube":

        from backend.services.ingest import ingest_youtube

        return await ingest_youtube(
            session_id,
            user_id,
            message,
            gemini_api_key=(provider_keys.get("gemini") or {}).get("api_key"),
        )


    elif input_type == "website":

        from backend.services.ingest import ingest_website

        return await ingest_website(
            session_id,
            user_id,
            message,
            gemini_api_key=(provider_keys.get("gemini") or {}).get("api_key"),
        )


    elif input_type == "github":

        from backend.services.ingest import ingest_github

        return await ingest_github(
            session_id,
            user_id,
            message,
            gemini_api_key=(provider_keys.get("gemini") or {}).get("api_key"),
        )


    elif input_type == "image":

        from backend.services.ingest import ingest_image

        return await ingest_image(
            session_id=session_id,
            owner_id=user_id,
            image_path=message,
            provider=provider,
            model=model,
            provider_keys=provider_keys,
        )


    elif input_type == "document":

        from backend.services.ingest import ingest_document

        return await ingest_document(
            session_id,
            user_id,
            message,
            gemini_api_key=(provider_keys.get("gemini") or {}).get("api_key"),
        )


    elif input_type == "folder":

        from backend.services.ingest import ingest_folder

        return await ingest_folder(
            session_id,
            user_id,
            message,
            gemini_api_key=(provider_keys.get("gemini") or {}).get("api_key"),
        )


    # =====================================================
    # NORMAL CHAT
    # =====================================================

    elif input_type == "chat":

        answer = await chat(

            session_id=session_id,

            question=message,

            provider=provider,

            model=model,
            voice_mode=voice_mode,
            user_id=user_id,
            provider_keys=provider_keys,

        )


        return {

            "status": "success",

            "answer": answer

        }


    # =====================================================
    # UNSUPPORTED
    # =====================================================

    return {

        "status": "error",

        "message": "Unsupported input."

    }
