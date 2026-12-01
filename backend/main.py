from fastapi import (
    FastAPI,
    UploadFile,
    File,
    Depends,
    Form,
    HTTPException,
    status,
    Header,
    Query,
)

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response

import uuid
import io
import os
import asyncio
import logging
import time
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
from backend.core.usage import ensure_session_owner, require_owned_session, finalize_free_response, get_usage, release_free_response, reserve_free_response
from backend.core.models import validate_chat_model
from backend.core.streaming import ChatStreamResponse, stream_events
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

from backend.database.mongo import client, db, sessions_collection
from backend.schemas.image import ImageGenerationRequest
from backend.services.image_entitlements import (
    IMAGE_FALLBACK_MESSAGE,
    get_current_plan,
    plan_allows_image_provider,
)
from backend.security.rate_limit import rate_limiter
from backend.security.origins import TRUSTED_FRONTEND_ORIGINS


# =========================================================
# APP
# =========================================================

app = FastAPI(
    title="AXEL",
    version="1.0.0",
)
logger = logging.getLogger(__name__)


@app.middleware("http")
async def add_security_response_headers(request, call_next):
    route_limits = {
        "/auth/refresh": (30, 60),
        "/message": (60, 60),
        "/transcribe": (20, 60),
        "/tts": (30, 60),
        "/generate-image": (10, 60 * 60),
        "/edit-image": (10, 60 * 60),
        "/upload": (20, 60 * 60),
        "/payment/create-order": (10, 60 * 60),
        "/payment/verify": (20, 60 * 60),
        "/api/settings/api-keys/chat-model": (30, 60),
        "/image-generation/eligibility": (60, 60),
        "/api/chat/usage": (60, 60),
        "/api/chat/conversations": (60, 60),
    }
    rate = route_limits.get(request.url.path)
    if rate:
        client_host = request.client.host if request.client else "unknown"
        authorization = request.headers.get("authorization", "")
        # Hash the bearer token inside the limiter; it is never logged or stored.
        if request.url.path == "/auth/refresh":
            identity = request.cookies.get("axel_refresh") or client_host
        else:
            identity = authorization if authorization.lower().startswith("bearer ") else client_host
        allowed, retry_after = rate_limiter.allow(identity, request.url.path, rate[0], rate[1])
        if not allowed:
            response = JSONResponse(status_code=429, content={"detail": "Too many requests. Please wait before trying again."})
            response.headers["Retry-After"] = str(retry_after)
            response.headers["Cache-Control"] = "no-store"
            return response
    max_body_bytes = {
        "/auth/signup": 16 * 1024,
        "/auth/signin": 16 * 1024,
        "/auth/refresh": 16 * 1024,
        "/auth/logout": 16 * 1024,
        "/message": 256 * 1024,
        "/generate-image": 256 * 1024,
        "/tts": 256 * 1024,
        "/transcribe": 27 * 1024 * 1024,
        "/upload": 27 * 1024 * 1024,
        "/edit-image": 14 * 1024 * 1024,
    }.get(request.url.path)
    if max_body_bytes is not None:
        content_length = request.headers.get("content-length")
        if content_length:
            try:
                if int(content_length) > max_body_bytes:
                    return JSONResponse(status_code=413, content={"detail": "Request body exceeds the allowed size."})
            except ValueError:
                return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length header."})
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(self), geolocation=()")
    if request.url.path.startswith(("/auth/", "/message", "/upload", "/attachments/", "/generated-images/", "/image-generation/", "/settings/", "/api/settings/", "/api/chat/", "/payment/")):
        response.headers["Cache-Control"] = "no-store"
    return response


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

image_assets = db["image_assets"]

@app.post("/generate-image")
async def generate_image_endpoint(data: ImageGenerationRequest, session_id: str = Depends(get_session_id), user: dict = Depends(require_authenticated_user), x_request_id: str | None = Header(default=None, alias="X-Request-ID")):
    from backend.services.nvidia_images import generate
    user_id = str(user["user_id"])
    await ensure_session_owner(session_id, user_id)
    if data.provider not in {"gemini", "groq", "openai", "nvidia"}:
        raise HTTPException(status_code=422, detail="Unsupported image-generation provider.")
    current_plan = await get_current_plan(user_id)
    provider_allowed = plan_allows_image_provider(current_plan, data.provider)
    keys = await resolve_provider_keys(user_id)
    if not provider_allowed:
        from backend.services.nvidia_images import LIMIT_MESSAGE, quota as image_quota
        current_quota = await image_quota(user_id)
        nvidia_available = (
            plan_allows_image_provider(current_plan, "nvidia")
            and bool(keys["nvidia"]["api_key"])
            and current_quota["remaining"] > 0
        )
        fallback_reason = None
        if not plan_allows_image_provider(current_plan, "nvidia"):
            fallback_reason = "Your current AXEL plan does not include image generation."
        elif not keys["nvidia"]["api_key"]:
            fallback_reason = "NVIDIA image generation is not configured. Add an NVIDIA API key in Settings → AI Providers or configure NVIDIA_API_KEY on the backend."
        elif current_quota["remaining"] == 0:
            fallback_reason = LIMIT_MESSAGE
        detail = {
            "code": "IMAGE_PROVIDER_UNSUPPORTED" if data.provider != "nvidia" else "IMAGE_PLAN_NOT_ELIGIBLE",
            "message": IMAGE_FALLBACK_MESSAGE,
            "alternative_provider": "nvidia",
            "alternative_available": nvidia_available,
            "alternative_reason": None if nvidia_available else fallback_reason,
            "quota": current_quota,
        }
        raise HTTPException(status_code=403, detail=detail)
    if data.provider != "nvidia":
        # Defensive: only NVIDIA currently has an image-generation integration.
        raise HTTPException(status_code=403, detail={
            "code": "IMAGE_PROVIDER_UNSUPPORTED",
            "message": IMAGE_FALLBACK_MESSAGE,
            "alternative_provider": "nvidia",
            "alternative_available": bool(keys["nvidia"]["api_key"]),
            "alternative_reason": None if keys["nvidia"]["api_key"] else (
                "NVIDIA image generation is not configured. Add an NVIDIA API key in Settings → AI Providers or configure NVIDIA_API_KEY on the backend."
            ),
        })
    request_id = (x_request_id or str(uuid.uuid4())).strip()
    if not request_id or "." in request_id or request_id.startswith("$"):
        raise HTTPException(status_code=400, detail="Invalid request identifier.")
    return await generate(
        user_id, session_id, data.prompt, keys["nvidia"]["api_key"],
        data.aspect_ratio, data.image_size, data.user_message_id,
        data.assistant_message_id, request_id,
    )


@app.get("/image-generation/eligibility")
async def image_generation_eligibility(
    provider: str = Query(default="nvidia"),
    user: dict = Depends(require_authenticated_user),
):
    if provider not in {"gemini", "groq", "openai", "nvidia"}:
        raise HTTPException(status_code=422, detail="Unsupported image-generation provider.")
    user_id = str(user["user_id"])
    plan = await get_current_plan(user_id)
    keys = await resolve_provider_keys(user_id)
    from backend.services.nvidia_images import LIMIT_MESSAGE, quota as image_quota
    quota_status = await image_quota(user_id)
    plan_allowed = plan_allows_image_provider(plan, provider)
    provider_supported = provider == "nvidia"
    configured = bool(keys["nvidia"]["api_key"])
    quota_available = quota_status["remaining"] > 0
    nvidia_plan_allowed = plan_allows_image_provider(plan, "nvidia")
    allowed = plan_allowed and provider_supported and configured and quota_available
    alternative_available = nvidia_plan_allowed and configured and quota_available
    alternative_reason = None
    if not nvidia_plan_allowed:
        alternative_reason = "Your current AXEL plan does not include image generation."
    elif not configured:
        alternative_reason = (
            "NVIDIA image generation is not configured. Add an NVIDIA API key in Settings → AI Providers or configure NVIDIA_API_KEY on the backend."
        )
    elif not quota_available:
        alternative_reason = LIMIT_MESSAGE

    if provider_supported and plan_allowed and not configured:
        error_message = alternative_reason
    elif provider_supported and plan_allowed and not quota_available:
        error_message = LIMIT_MESSAGE
    else:
        error_message = IMAGE_FALLBACK_MESSAGE

    return {
        "allowed": allowed,
        "selected_provider": provider,
        "code": None if allowed else (
            "IMAGE_PROVIDER_UNSUPPORTED" if not provider_supported else
            "IMAGE_PLAN_NOT_ELIGIBLE" if not plan_allowed else
            "IMAGE_PROVIDER_NOT_CONFIGURED" if not configured else
            "IMAGE_QUOTA_EXHAUSTED"
        ),
        "message": None if allowed else error_message,
        "alternative_provider": "nvidia",
        "alternative_available": alternative_available,
        "alternative_reason": alternative_reason,
        "quota": quota_status,
    }


@app.post("/edit-image")
async def edit_image_endpoint(file: UploadFile = File(...), prompt: str = Form(...), session_id: str = Depends(get_session_id), user: dict = Depends(require_authenticated_user), x_request_id: str | None = Header(default=None, alias="X-Request-ID")):
    image_started = time.perf_counter()
    request_id = x_request_id or str(uuid.uuid4())
    user_id = str(user["user_id"])
    await ensure_session_owner(session_id, user_id)
    if file.content_type not in {"image/png", "image/jpeg", "image/webp", "application/octet-stream"}:
        raise HTTPException(415, "Upload a PNG, JPEG, or WebP image to edit.")
    content = await file.read(12 * 1024 * 1024 + 1)
    if len(content) > 12 * 1024 * 1024:
        raise HTTPException(413, "Image exceeds the 12 MB limit.")
    from PIL import Image
    try:
        with Image.open(io.BytesIO(content)) as source_image:
            source_image.verify()
            source_mime = Image.MIME.get(source_image.format)
            width, height = source_image.size
        if source_mime not in {"image/png", "image/jpeg", "image/webp"}:
            raise HTTPException(415, "Upload a PNG, JPEG, or WebP image to edit.")
        if width * height > 25_000_000:
            raise HTTPException(413, "Image dimensions exceed the 25-megapixel editing limit.")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(422, "The uploaded image is invalid or corrupted.") from None
    source_id = uuid.uuid4().hex
    try:
        await image_assets.insert_one({"_id": source_id, "owner_id": user_id, "session_id": session_id, "content_type": source_mime, "data": content})
    except Exception as exc:
        logger.error("Image edit source persistence failed | request=%s exception_type=%s", request_id, type(exc).__name__)
        raise HTTPException(503, "AXEL could not securely preserve the original image. Please retry.") from None
    source_url = f"/generated-images/{source_id}?session_id={session_id}"
    keys = await resolve_provider_keys(user_id)
    key = keys["nvidia"]["api_key"]
    logger.info("image request=%s provider=nvidia model=flux.2-klein-4b operation=edit credential_source=%s", request_id, "personal" if keys["nvidia"]["personal"] else "developer")
    if not key:
        raise HTTPException(503, {"message": "Image editing is unavailable because no NVIDIA API key is configured.", "source_image_url": source_url})
    from backend.services.nvidia_images import edit as edit_nvidia_image, image_bucket
    try:
        result, result_mime = await edit_nvidia_image(prompt, key, content)
    except Exception as error:
        status_code = _provider_status(error)
        error_detail = error.detail if isinstance(error, HTTPException) else None
        if isinstance(error_detail, dict):
            error_detail = error_detail.get("message")
        logger.warning("image request=%s provider=nvidia model=flux.2-klein-4b status=%s category=%s duration_ms=%.1f", request_id, status_code or "unknown", _image_error_category(status_code, error_detail), (time.perf_counter()-image_started)*1000)
        if isinstance(error, HTTPException):
            raise HTTPException(error.status_code, {"message": error.detail, "source_image_url": source_url}) from None
        raise HTTPException(502, {"message": "NVIDIA image editing failed. Check the NVIDIA key, model access, and provider status, then retry.", "source_image_url": source_url}) from None
    image_id = uuid.uuid4().hex
    try:
        await image_bucket().upload_from_stream_with_id(image_id, image_id, result, metadata={
            "owner": user_id, "session": session_id, "mime": result_mime,
            "model": "black-forest-labs/flux.2-klein-4b", "operation": "edit", "source_image_id": source_id,
        })
    except Exception as exc:
        logger.error("Image edit persistence failed | request=%s exception_type=%s", request_id, type(exc).__name__)
        raise HTTPException(503, {"message": "NVIDIA returned an edited image, but AXEL could not save it. Please retry.", "source_image_url": source_url}) from None
    logger.info("image request=%s provider=nvidia model=flux.2-klein-4b operation=edit status=success duration_ms=%.1f", request_id, (time.perf_counter()-image_started)*1000)
    return {"status": "success", "image_url": f"/generated-images/{image_id}?session_id={session_id}", "source_image_url": f"/generated-images/{source_id}?session_id={session_id}"}

def _provider_status(error: Exception):
    response = getattr(error, "response", None)
    return getattr(error, "code", None) or getattr(error, "status_code", None) or getattr(response, "status_code", None)

def _image_error_category(status_code, detail=None):
    if status_code == 502 and isinstance(detail, str) and "NVIDIA rejected the API key" in detail:
        return "provider_auth"
    return {
        400: "request_rejected", 401: "axel_auth", 402: "provider_billing",
        403: "provider_permission", 404: "model_unavailable",
        413: "image_too_large", 415: "unsupported_image_type",
        422: "invalid_image_or_prompt", 429: "quota_or_rate_limit",
        503: "configuration_or_storage", 504: "provider_timeout",
    }.get(status_code, "provider_error")

def _image_error_message(error: Exception, status_code=None, personal_key=False) -> str:
    if status_code in {401, 403}:
        return "Your Gemini image API key was rejected. Update the personal key in Settings." if personal_key else "The configured Gemini image API key was rejected. The backend operator must update GEMINI_API_KEY."
    if status_code == 429:
        return "Gemini image quota or rate limit reached. Check billing and usage, then try again later."
    if status_code in {400, 404}:
        return "Gemini could not process this image request. Check the image format and prompt."
    if status_code and status_code >= 500:
        return "Gemini image generation is temporarily unavailable. Please try again."
    if isinstance(error, ValueError) and str(error) == "IMAGE_PROVIDER_KEY_MISSING":
        return "Image generation is unavailable because no Gemini API key is configured."
    return "Gemini could not complete the image request. Please try again."

@app.get("/generated-images/{image_id}")
async def get_generated_image(image_id: str, session_id: str, user: dict = Depends(require_authenticated_user)):
    from backend.services.nvidia_images import image_bucket
    owner = str(user["user_id"])
    await require_owned_session(session_id, owner)
    metadata = await db["generated_images.files"].find_one(
        {"_id": image_id, "metadata.owner": owner, "metadata.session": session_id}, {"_id": 1})
    if metadata:
        asset = await image_bucket().open_download_stream(image_id)
        return Response(await asset.read(), media_type=asset.metadata["mime"],
                        headers={"Cache-Control": "private, no-store"})
    asset = await image_assets.find_one({"_id": image_id, "owner_id": str(user["user_id"]), "session_id": session_id})
    if not asset:
        raise HTTPException(404, "Image not found.")
    return Response(content=asset["data"], media_type=asset["content_type"], headers={"Cache-Control": "private, no-store"})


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
    except Exception as exc:
        logger.error("MongoDB connection failed | category=connectivity exception_type=%s", type(exc).__name__)
        return

    try:
        from backend.auth.sessions import ensure_refresh_indexes
        await ensure_refresh_indexes()
    except Exception as exc:
        logger.error("Refresh-session index initialization failed | exception_type=%s", type(exc).__name__)


# =========================================================
# CORS
# =========================================================

app.add_middleware(

    CORSMiddleware,

    allow_origins=list(TRUSTED_FRONTEND_ORIGINS),

    allow_credentials=True,

    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allow_headers=["Accept", "Authorization", "Content-Type", "X-Request-ID", "X-Session-ID"],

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
    audio = await file.read(25 * 1024 * 1024 + 1)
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
        logger.error("TTS synthesis request failed | exception_type=%s", type(exc).__name__)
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
    accept: str = Header(default="application/json"),

):
    request_started = time.perf_counter()
    try:

        logger.info("chat request received | provider=%s model=%s", data.provider, data.model)


        user_id = str(user["user_id"])
        provider = data.provider.lower().strip()
        if provider not in {"gemini", "groq", "openai", "nvidia"}:
            raise HTTPException(status_code=400, detail="Unsupported provider.")
        selected_model = validate_chat_model(provider, data.model)
        database_started = time.perf_counter()
        await ensure_session_owner(session_id, user_id)
        provider_keys = await resolve_provider_keys(user_id)
        logger.info("chat_timing stage=owner_and_keys duration_ms=%.1f", (time.perf_counter() - database_started) * 1000)
        personal_key = bool((provider_keys.get(provider) or {}).get("personal"))
        request_id = (x_request_id or str(uuid.uuid4())).strip()
        if not request_id or "." in request_id or request_id.startswith("$"):
            raise HTTPException(status_code=400, detail="Invalid request identifier.")
        is_chat = detect_input_type(data.message) == "chat"
        if is_chat and "application/x-ndjson" in accept:
            return ChatStreamResponse(
                stream_events(data, session_id, user_id, provider_keys, selected_model, request_id, request_started),
                media_type="application/x-ndjson",
                headers={"Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no"},
            )
        reserved = False
        if is_chat and not personal_key:
            reserved = await reserve_free_response(session_id, user_id, provider, request_id)
        try:
            response = await process_message(

            session_id=session_id,

            message=data.message,

            provider=data.provider,

            model=selected_model,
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
    finally:
        logger.info("chat_timing stage=request_total duration_ms=%.1f", (time.perf_counter() - request_started) * 1000)


@app.get("/api/chat/usage")
async def chat_usage(
    provider: str = "gemini",
    session_id: str = Depends(get_session_id),
    user: dict = Depends(require_authenticated_user),
):
    provider = provider.lower().strip()
    if provider not in {"gemini", "groq", "openai", "nvidia"}:
        raise HTTPException(status_code=400, detail="Unsupported provider.")
    user_id = str(user["user_id"])
    provider_keys = await resolve_provider_keys(user_id)
    return await get_usage(session_id, user_id, provider, bool(provider_keys[provider]["personal"]))


@app.get("/api/chat/conversations")
async def list_conversations(response: Response, user: dict = Depends(require_authenticated_user)):
    """Return only conversations owned by the authenticated JWT subject."""
    response.headers["Cache-Control"] = "private, no-store"
    user_id = str(user["user_id"])
    cursor = sessions_collection.find(
        {"owner_id": user_id, "ownership_verified": True},
        {"_id": 1, "history": 1, "created_at": 1, "updated_at": 1},
    ).sort("updated_at", -1).limit(200)
    sessions = await cursor.to_list(length=200)

    conversations = []
    for session in sessions:
        history = []
        for index, message in enumerate(session.get("history", [])):
            if not isinstance(message, dict) or message.get("role") not in {"user", "assistant"}:
                continue
            item = {
                "id": message.get("id") or (
                    f"{session['_id']}:{message.get('request_id')}:{message['role']}"
                    if message.get("request_id") else f"{session['_id']}:{index}"
                ),
                "role": message["role"],
                "content": str(message.get("content") or ""),
            }
            if message.get("createdAt") is not None:
                item["createdAt"] = message["createdAt"]
            if message.get("type") == "image" and message.get("imageUrl"):
                item["type"] = "image"
                item["imageUrl"] = message["imageUrl"]
            attachment = message.get("attachment")
            if isinstance(attachment, dict):
                item["attachment"] = {
                    key: attachment[key]
                    for key in ("id", "name", "type", "isImage", "isPdf", "url")
                    if key in attachment
                }
            history.append(item)
        first_user = next((item for item in history if item["role"] == "user"), {})
        title = first_user.get("content", "")[:40] or first_user.get("attachment", {}).get("name") or "New Chat"
        conversations.append({
            "session_id": session["_id"],
            "title": title,
            "messages": history,
            "created_at": session.get("created_at"),
            "updated_at": session.get("updated_at") or session.get("created_at"),
        })
    return {"conversations": conversations}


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
    accept: str = Header(default="application/json"),
):
    started = time.perf_counter()
    temp_path = None
    permanent_path = None
    metadata_saved = False
    index_reference = None
    user_id = str(user["user_id"])
    provider = provider.lower().strip()
    if provider not in {"gemini", "groq", "openai", "nvidia"}:
        raise HTTPException(status_code=400, detail="Unsupported provider.")
    model = validate_chat_model(provider, model)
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
                session_id=session_id, owner_id=user_id, image_path=str(temp_path), provider=provider,
                model=model, instruction=instruction, filename=safe_name,
                provider_keys=provider_keys,
            )
            source = "image"
        else:
            from backend.services.ingest import ingest_document
            ingest_result = await ingest_document(
                session_id, user_id, str(temp_path), filename=safe_name,
                gemini_api_key=provider_keys["gemini"]["api_key"],
            )
            source = "document"
        index_reference = ingest_result.get("index")

        # Keep a durable copy only after extraction and indexing succeed.
        shutil.move(str(temp_path), str(permanent_path))
        temp_path = None
        await save_attachment_metadata(session_id, {
            **attachment, "session_id": session_id, "storage_path": str(permanent_path),
        }, user_id)
        metadata_saved = True

        if "application/x-ndjson" in accept:
            async def rollback():
                await _rollback_upload_index(index_reference, session_id, user_id)
                await delete_attachment_metadata(session_id, attachment_id, user_id)
                permanent_path.unlink(missing_ok=True)

            events = stream_events(
                MessageRequest(message=instruction, provider=provider, model=model),
                session_id, user_id, provider_keys, model, request_id, started,
                attachment=attachment, pre_reserved=reservation_active, rollback=rollback,
            )
            reservation_active = False  # The stream owns cleanup after this point.
            return ChatStreamResponse(events, media_type="application/x-ndjson",
                                      headers={"Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no"})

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
        await _rollback_upload_index(index_reference, session_id, user_id)
        if metadata_saved and attachment:
            await delete_attachment_metadata(session_id, attachment["id"], user_id)
        if permanent_path and permanent_path.exists():
            permanent_path.unlink(missing_ok=True)
        return JSONResponse(
            status_code=error.status_code,
            content={"status": "error", "message": str(error.detail), "session_id": session_id},
        )
    except FileExtractionError as error:
        logger.warning("Uploaded file extraction rejected | category=%s", type(error).__name__)
        await _rollback_upload_index(index_reference, session_id, user_id)
        if metadata_saved and attachment:
            await delete_attachment_metadata(session_id, attachment["id"], user_id)
        if permanent_path and permanent_path.exists():
            permanent_path.unlink(missing_ok=True)
        return JSONResponse(
            status_code=422,
            content={"status": "error", "message": "The file could not be read. Check that it is a supported, non-corrupt file and try again.", "session_id": session_id},
        )
    except Exception as error:
        logger.error("Upload processing failed (%s).", type(error).__name__)
        await _rollback_upload_index(index_reference, session_id, user_id)
        if metadata_saved and attachment:
            await delete_attachment_metadata(session_id, attachment["id"], user_id)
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
            except OSError as error:
                logger.error("Temporary upload cleanup failed | exception_type=%s", type(error).__name__)
        await file.close()


async def _rollback_upload_index(index_reference, session_id: str, user_id: str):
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
            user_id,
        )
        if not remaining:
            await remove_loaded_collection(session_id, collection_name, user_id)
        logger.info("Rolled back failed upload index for document %s", index_reference["document_id"])
    except Exception as error:
        logger.error("Failed to roll back incomplete upload indexing | exception_type=%s", type(error).__name__)


@app.get("/attachments/{attachment_id}")
async def get_attachment(
    attachment_id: str,
    session_id: str,
    user: dict = Depends(require_authenticated_user),
):
    try:
        uuid.UUID(attachment_id)
    except ValueError:
        raise HTTPException(404, "Attachment not found.")
    user_id = str(user["user_id"])
    try:
        await require_owned_session(session_id, user_id)
    except HTTPException:
        raise HTTPException(404, "Attachment not found.") from None
    metadata = await get_attachment_metadata(session_id, attachment_id, user_id)
    if not metadata:
        raise HTTPException(404, "Attachment not found.")
    path = Path(metadata.get("storage_path", "")).resolve()
    attachment_root = (Path(os.getenv("AXEL_UPLOAD_DIR", "backend/uploads")).resolve() / "persisted")
    if path.parent != attachment_root or not path.is_file():
        raise HTTPException(404, "Attachment file is no longer available.")
    return FileResponse(path, media_type=metadata.get("type"), headers={
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
    })
