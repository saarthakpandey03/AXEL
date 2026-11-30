from fastapi import (
    FastAPI,
    UploadFile,
    File,
    Depends,
    Form,
    HTTPException,
    status,
    Header,
)

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response

import uuid
import os
import asyncio
import logging
import mimetypes
import shutil
from pathlib import Path


# =========================================================
# CORE
# =========================================================

from backend.auth.dependencies import require_authenticated_user
from backend.core.dependencies import get_session_id
from backend.core.router import process_message
from backend.core.chat import chat
from backend.core.provider_keys import create_groq_client, encryption_storage_status, resolve_provider_keys, safe_provider_error
from backend.core.classifier import detect_input_type
from backend.core.usage import ensure_session_owner, finalize_free_response, get_usage, release_free_response, reserve_free_response
from backend.core.session import (
    delete_attachment_metadata,
    get_attachment_metadata,
    remove_loaded_collection,
    save_attachment_metadata,
)
from backend.services.ingest import FileExtractionError


# =========================================================
# SCHEMAS
# =========================================================

from backend.schemas.chat import MessageRequest, TTSRequest
from backend.core.tts import synthesize_speech_bytes


# =========================================================
# AUTH
# =========================================================

from backend.auth.router import router as auth_router


# =========================================================
# PAYMENT
# =========================================================

from backend.payment.router import router as payment_router
from backend.settings.router import router as provider_keys_router


# =========================================================
# DATABASE
# =========================================================

from backend.database.mongo import client


# =========================================================
# APP
# =========================================================

app = FastAPI(
    title="AXEL",
    version="1.0.0",
)
logger = logging.getLogger(__name__)


# =========================================================
# ROUTERS
# =========================================================

# Auth router already has prefix="/auth"
app.include_router(auth_router)

# Payment router
# Keep this without an extra prefix for now.
# We will check payment/router.py separately.
app.include_router(payment_router)

# Personal provider key management
app.include_router(provider_keys_router)


# =========================================================
# STARTUP
# =========================================================

@app.on_event("startup")
async def startup_event():

    encryption_status = encryption_storage_status()
    logger.info(
        "BYOK encryption initialization | variable_present=%s initialized=%s category=%s",
        encryption_status["variable_present"],
        encryption_status["initialized"],
        encryption_status["category"],
    )

    try:

        await client.admin.command("ping")

        print("MongoDB connected successfully")

    except Exception as e:

        print(
            f"MongoDB connection failed: {e}"
        )


# =========================================================
# CORS
# =========================================================

app.add_middleware(

    CORSMiddleware,

    allow_origins=[

        "http://localhost:5173",
        "http://127.0.0.1:5173",

        "https://axel-henna.vercel.app",

    ],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],

    expose_headers=["X-AXEL-Voice"],

)


# =========================================================
# HOME
# =========================================================

@app.get("/")
def home():

    return {
        "message":
            "AXEL AI Assistant API Running 🚀"
    }


# =========================================================
# HEALTH CHECK
# =========================================================

@app.get("/health")
def health_check():

    return {
        "status": "ok",
        "message": "AXEL backend is running"
    }


@app.post("/transcribe")
async def transcribe_audio(
    file: UploadFile = File(...),
    user: dict = Depends(require_authenticated_user),
):
    """Transcribe voice input with Groq's multilingual Whisper model."""
    provider_keys = await resolve_provider_keys(str(user["user_id"]))
    groq_key = provider_keys["groq"]["api_key"]
    if not groq_key:
        raise HTTPException(status_code=503, detail="Voice transcription is not configured on the server.")
    audio = await file.read()
    if not audio:
        raise HTTPException(status_code=400, detail="The audio recording is empty.")
    if len(audio) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="The recording is too large. Please record a shorter message.")
    import io
    groq_client = create_groq_client(groq_key)
    try:
        result = await asyncio.to_thread(
            groq_client.audio.transcriptions.create,
            file=(file.filename or "voice.webm", io.BytesIO(audio), file.content_type or "audio/webm"),
            model="whisper-large-v3-turbo",
            response_format="json",
        )
    except Exception as exc:
        logger.error("Voice transcription failed (%s).", type(exc).__name__)
        if provider_keys["groq"]["personal"]:
            raise safe_provider_error("groq", exc) from None
        raise HTTPException(status_code=502, detail="Voice transcription failed. Please try again.") from exc
    finally:
        groq_client.close()
    text = (getattr(result, "text", None) or "").strip()
    if not text:
        raise HTTPException(status_code=422, detail="No speech could be recognized in the recording.")
    return {"text": text}


@app.post("/tts")
async def text_to_speech(
    data: TTSRequest,
    _user: dict = Depends(require_authenticated_user),
):
    """Synthesize speech with Edge TTS using Indian male neural voices."""
    text = (data.text or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is required for speech synthesis.")
    if len(text) > 4000:
        raise HTTPException(status_code=413, detail="Text is too long for a single synthesis request.")

    language = data.language if data.language in {"auto", "en", "hi"} else "auto"

    try:
        audio_bytes, voice_id = await synthesize_speech_bytes(text, language=language)
    except Exception as exc:
        logger.exception("TTS synthesis request failed")
        raise HTTPException(
            status_code=502,
            detail="Speech synthesis is temporarily unavailable.",
        ) from exc

    return Response(
        content=audio_bytes,
        media_type="audio/mpeg",
        headers={
            "Cache-Control": "no-store",
            "X-AXEL-Voice": voice_id,
        },
    )


# =========================================================
# CHAT / MESSAGE
# =========================================================

@app.post("/message")
async def message(

    data: MessageRequest,

    session_id: str = Depends(
        get_session_id
    ),
    user: dict = Depends(require_authenticated_user),
    x_request_id: str | None = Header(default=None, alias="X-Request-ID"),

):

    try:

        print(
            "\n========== MESSAGE REQUEST =========="
        )

        print(
            "session_id:",
            session_id
        )

        print(
            "message:",
            data.message
        )

        print(
            "provider:",
            data.provider
        )

        print(
            "model:",
            data.model
        )

        print(
            "=====================================\n"
        )


        user_id = str(user["user_id"])
        provider = data.provider.lower().strip()
        if provider not in {"gemini", "groq"}:
            raise HTTPException(status_code=400, detail="Unsupported provider.")
        await ensure_session_owner(session_id, user_id)
        provider_keys = await resolve_provider_keys(user_id)
        personal_key = bool((provider_keys.get(provider) or {}).get("personal"))
        request_id = (x_request_id or str(uuid.uuid4())).strip()
        if not request_id or "." in request_id or request_id.startswith("$"):
            raise HTTPException(status_code=400, detail="Invalid request identifier.")
        reserved = False
        if detect_input_type(data.message) == "chat" and not personal_key:
            reserved = await reserve_free_response(session_id, user_id, provider, request_id)
        try:
            response = await process_message(

            session_id=session_id,

            message=data.message,

            provider=data.provider,

            model=data.model,
            voice_mode=data.voice_mode,
            user_id=user_id,
            provider_keys=provider_keys,
            )
        except Exception:
            if reserved:
                await release_free_response(session_id, user_id, provider, request_id)
            raise


        if not isinstance(
            response,
            dict
        ):

            response = {

                "status": "success",

                "answer": str(response),

            }


        response["session_id"] = session_id
        if reserved:
            await finalize_free_response(session_id, user_id, provider, request_id)
        response["usage"] = await get_usage(session_id, user_id, provider, personal_key)


        return response


    except HTTPException:
        raise

    except Exception as e:
        logger.error("Message request failed (%s).", type(e).__name__)

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI provider could not return a response. Please retry or switch providers.",
        ) from e


@app.get("/api/chat/usage")
async def chat_usage(
    provider: str = "gemini",
    session_id: str = Depends(get_session_id),
    user: dict = Depends(require_authenticated_user),
):
    provider = provider.lower().strip()
    if provider not in {"gemini", "groq"}:
        raise HTTPException(status_code=400, detail="Unsupported provider.")
    user_id = str(user["user_id"])
    provider_keys = await resolve_provider_keys(user_id)
    return await get_usage(session_id, user_id, provider, bool(provider_keys[provider]["personal"]))


# =========================================================
# FILE UPLOAD
# =========================================================

@app.post("/upload")
async def upload(
    file: UploadFile = File(...),
    message: str = Form(""),
    provider: str = Form("gemini"),
    model: str | None = Form(None),
    session_id: str = Depends(get_session_id),
    user: dict = Depends(require_authenticated_user),
    x_request_id: str | None = Header(default=None, alias="X-Request-ID"),
):
    temp_path = None
    permanent_path = None
    metadata_saved = False
    index_reference = None
    user_id = str(user["user_id"])
    provider = provider.lower().strip()
    if provider not in {"gemini", "groq"}:
        raise HTTPException(status_code=400, detail="Unsupported provider.")
    await ensure_session_owner(session_id, user_id)
    provider_keys = await resolve_provider_keys(user_id)
    personal_key = bool((provider_keys.get(provider) or {}).get("personal"))
    request_id = (x_request_id or str(uuid.uuid4())).strip()
    if not request_id or "." in request_id or request_id.startswith("$"):
        raise HTTPException(status_code=400, detail="Invalid request identifier.")
    reservation_active = False
    if not personal_key:
        await reserve_free_response(session_id, user_id, provider, request_id)
        reservation_active = True
    uploads_root = Path(os.getenv("AXEL_UPLOAD_DIR", "backend/uploads")).resolve()
    temp_dir = uploads_root / "tmp"
    permanent_dir = uploads_root / "persisted"
    try:
        safe_name = Path(file.filename or "upload").name
        extension = Path(safe_name).suffix.lower()
        supported_images = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
        from backend.loaders.document import SUPPORTED_EXTENSIONS
        if extension not in SUPPORTED_EXTENSIONS | supported_images:
            raise HTTPException(422, f"Unsupported file format: {extension or 'unknown'}.")

        content = await file.read(25 * 1024 * 1024 + 1)
        if not content:
            raise HTTPException(400, "The uploaded file is empty.")
        if len(content) > 25 * 1024 * 1024:
            raise HTTPException(413, "File size exceeds 25 MB.")

        temp_dir.mkdir(parents=True, exist_ok=True)
        permanent_dir.mkdir(parents=True, exist_ok=True)
        attachment_id = str(uuid.uuid4())
        temp_path = temp_dir / f"{attachment_id}{extension}"
        permanent_path = permanent_dir / f"{attachment_id}{extension}"
        temp_path.write_bytes(content)
        content_type = mimetypes.guess_type(safe_name)[0] or file.content_type or "application/octet-stream"
        is_image = extension in supported_images
        attachment = {
            "id": attachment_id,
            "name": safe_name,
            "type": content_type,
            "isImage": is_image,
            "isPdf": extension == ".pdf",
            "url": f"/attachments/{attachment_id}?session_id={session_id}",
        }
        instruction = message.strip() or ("Describe this image." if is_image else "Summarize this file.")

        if is_image:
            from PIL import Image
            try:
                with Image.open(temp_path) as image:
                    image.verify()
            except Exception as error:
                raise HTTPException(422, "The uploaded image is invalid or corrupted.") from error
            from backend.services.ingest import ingest_image
            ingest_result = await ingest_image(
                session_id=session_id, image_path=str(temp_path), provider=provider,
                model=model, instruction=instruction, filename=safe_name,
                provider_keys=provider_keys,
            )
            source = "image"
        else:
            from backend.services.ingest import ingest_document
            ingest_result = await ingest_document(
                session_id, str(temp_path), filename=safe_name,
                gemini_api_key=provider_keys["gemini"]["api_key"],
            )
            source = "document"
        index_reference = ingest_result.get("index")

        # Keep a durable copy only after extraction and indexing succeed.
        shutil.move(str(temp_path), str(permanent_path))
        temp_path = None
        await save_attachment_metadata(session_id, {
            **attachment, "session_id": session_id, "storage_path": str(permanent_path),
        })
        metadata_saved = True

        try:
            answer = await chat(
                session_id=session_id, question=instruction, provider=provider,
                model=model, attachment=attachment, user_id=user_id,
                provider_keys=provider_keys,
            )
        except Exception:
            if reservation_active:
                await release_free_response(session_id, user_id, provider, request_id)
                reservation_active = False
            raise
        if reservation_active:
            await finalize_free_response(session_id, user_id, provider, request_id)
            reservation_active = False
        return {
            "status": "success", "answer": answer, "source": source,
            "file_name": safe_name, "attachment": attachment,
            "session_id": session_id,
            "usage": await get_usage(session_id, user_id, provider, personal_key),
        }
    except HTTPException as error:
        await _rollback_upload_index(index_reference, session_id)
        if metadata_saved and attachment:
            await delete_attachment_metadata(session_id, attachment["id"])
        if permanent_path and permanent_path.exists():
            permanent_path.unlink(missing_ok=True)
        return JSONResponse(
            status_code=error.status_code,
            content={"status": "error", "message": str(error.detail), "session_id": session_id},
        )
    except FileExtractionError as error:
        logger.exception("Uploaded file validation or extraction failed")
        await _rollback_upload_index(index_reference, session_id)
        if metadata_saved and attachment:
            await delete_attachment_metadata(session_id, attachment["id"])
        if permanent_path and permanent_path.exists():
            permanent_path.unlink(missing_ok=True)
        return JSONResponse(
            status_code=422,
            content={"status": "error", "message": str(error), "session_id": session_id},
        )
    except Exception as error:
        logger.error("Upload processing failed (%s).", type(error).__name__)
        await _rollback_upload_index(index_reference, session_id)
        if metadata_saved and attachment:
            await delete_attachment_metadata(session_id, attachment["id"])
        if permanent_path and permanent_path.exists():
            permanent_path.unlink(missing_ok=True)
        return JSONResponse(
            status_code=502,
            content={
                "status": "error",
                "message": "The file could not be processed. Please retry or choose another provider.",
                "session_id": session_id,
            },
        )
    finally:
        if reservation_active:
            await release_free_response(session_id, user_id, provider, request_id)
        if temp_path and temp_path.exists():
            try:
                temp_path.unlink()
            except OSError:
                logger.exception("Unable to remove temporary upload file")
        await file.close()


async def _rollback_upload_index(index_reference, session_id: str):
    if not index_reference:
        return
    from backend.database.vectorDB import delete_indexed_document
    try:
        collection_name = index_reference["collection_name"]
        remaining = await asyncio.to_thread(
            delete_indexed_document,
            collection_name,
            index_reference["document_id"],
            session_id,
        )
        if not remaining:
            await remove_loaded_collection(session_id, collection_name)
        logger.info("Rolled back failed upload index for document %s", index_reference["document_id"])
    except Exception:
        logger.exception("Failed to roll back incomplete upload indexing")


@app.get("/attachments/{attachment_id}")
async def get_attachment(attachment_id: str, session_id: str):
    try:
        uuid.UUID(attachment_id)
    except ValueError:
        raise HTTPException(404, "Attachment not found.")
    metadata = await get_attachment_metadata(session_id, attachment_id)
    if not metadata:
        raise HTTPException(404, "Attachment not found.")
    path = Path(metadata.get("storage_path", "")).resolve()
    attachment_root = (Path(os.getenv("AXEL_UPLOAD_DIR", "backend/uploads")).resolve() / "persisted")
    if path.parent != attachment_root or not path.is_file():
        raise HTTPException(404, "Attachment file is no longer available.")
    return FileResponse(path, media_type=metadata.get("type"), headers={"Content-Disposition": "inline"})
