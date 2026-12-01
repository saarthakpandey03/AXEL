import asyncio
import re
import time

from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId

from backend.auth.dependencies import require_authenticated_user
from backend.core.provider_keys import (
    create_gemini_client,
    create_groq_client,
    create_openai_client,
    create_nvidia_client,
    get_provider_key_status,
    remove_provider_key,
    save_provider_key,
    resolve_provider_keys,
)
from backend.schemas.provider_keys import ProviderKeyRequest
from backend.schemas.settings import GeminiModelPreference
from backend.core.models import DEFAULT_GEMINI_MODEL, GEMINI_CHAT_MODELS, validate_chat_model
from backend.database.mongo import users_collection

router = APIRouter(prefix="/api/settings/api-keys", tags=["Provider API keys"])
_test_locks: dict[str, asyncio.Lock] = {}
_test_attempts: dict[tuple[str, str], list[float]] = {}


def _user_id(user: dict) -> str:
    user_id = user.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid authenticated user.")
    return str(user_id)


def _provider_error_message(error: Exception) -> str:
    status = getattr(error, "status_code", None) or getattr(error, "code", None)
    try:
        status = int(status)
    except (TypeError, ValueError):
        status_match = re.search(r"\b(401|402|403|429)\b", str(error))
        status = int(status_match.group(1)) if status_match else None

    if status == 401:
        return "The API key was rejected. Check that it is correct and active."
    if status == 402:
        return "The provider reports a billing issue for this API key."
    if status == 403:
        return "The key does not have permission to use this provider API."
    if status == 429:
        return "The provider quota or rate limit was reached. Try again later."
    return "The provider could not validate this key right now. Check the key and try again."


async def _validate_key(provider: str, api_key: str) -> None:
    client = None
    try:
        if provider == "gemini":
            client = create_gemini_client(api_key)
            # Model listing validates the key and project access without
            # consuming generated tokens or altering any user data.
            await asyncio.to_thread(
                lambda: next(iter(client.models.list(config={"page_size": 1})), None)
            )
        else:
            if provider == "openai":
                client = create_openai_client(api_key)
                await asyncio.to_thread(lambda: client.models.list())
                return
            if provider == "nvidia":
                client = create_nvidia_client(api_key)
                await asyncio.to_thread(lambda: client.models.list())
                return
            client = create_groq_client(api_key)
            await asyncio.to_thread(lambda: next(iter(client.models.list()), None))
    except Exception as error:
        raise HTTPException(status_code=400, detail=_provider_error_message(error)) from None
    finally:
        close = getattr(client, "close", None)
        if callable(close):
            try:
                close()
            except Exception:
                pass


async def _limit_key_validation(user_id: str, provider: str) -> None:
    lock = _test_locks.setdefault(user_id, asyncio.Lock())
    async with lock:
        now = time.monotonic()
        key = (user_id, provider)
        recent_attempts = [stamp for stamp in _test_attempts.get(key, []) if now - stamp < 60]
        if len(recent_attempts) >= 5:
            raise HTTPException(status_code=429, detail="Too many key checks. Wait a minute and try again.")
        recent_attempts.append(now)
        _test_attempts[key] = recent_attempts


@router.get("")
async def provider_key_status(user: dict = Depends(require_authenticated_user)):
    return await get_provider_key_status(_user_id(user))


@router.post("/{provider}/test")
async def test_provider_key(
    provider: str,
    data: ProviderKeyRequest,
    user: dict = Depends(require_authenticated_user),
):
    if provider not in {"gemini", "groq", "openai", "nvidia"}:
        raise HTTPException(status_code=404, detail="Unsupported provider.")
    user_id = _user_id(user)
    await _limit_key_validation(user_id, provider)
    await _validate_key(provider, data.api_key.get_secret_value())
    return {"valid": True, "message": "Connection verified."}


@router.post("/{provider}")
async def save_key(
    provider: str,
    data: ProviderKeyRequest,
    user: dict = Depends(require_authenticated_user),
):
    if provider not in {"gemini", "groq", "openai", "nvidia"}:
        raise HTTPException(status_code=404, detail="Unsupported provider.")
    user_id = _user_id(user)
    await _limit_key_validation(user_id, provider)
    await _validate_key(provider, data.api_key.get_secret_value())
    result = await save_provider_key(user_id, provider, data.api_key.get_secret_value())
    return {"success": True, **result}


@router.delete("/{provider}")
async def delete_key(provider: str, user: dict = Depends(require_authenticated_user)):
    if provider not in {"gemini", "groq", "openai", "nvidia"}:
        raise HTTPException(status_code=404, detail="Unsupported provider.")
    await remove_provider_key(_user_id(user), provider)
    return {"success": True, "configured": False}


def _user_object_id(user: dict) -> ObjectId:
    try:
        return ObjectId(_user_id(user))
    except Exception as error:
        raise HTTPException(status_code=401, detail="Invalid authenticated user.") from error


@router.get("/chat-model")
async def get_chat_model(user: dict = Depends(require_authenticated_user)):
    record = await users_collection.find_one(
        {"_id": _user_object_id(user)}, {"preferences.gemini_model": 1}
    ) or {}
    model = ((record.get("preferences") or {}).get("gemini_model")) or DEFAULT_GEMINI_MODEL
    availability = {model_id: None for model_id in GEMINI_CHAT_MODELS}
    keys = await resolve_provider_keys(_user_id(user))
    key = keys["gemini"]["api_key"]
    if key:
        client = None
        try:
            client = create_gemini_client(key)
            def list_supported():
                return {
                    str(getattr(item, "name", "")).removeprefix("models/")
                    for item in client.models.list()
                    if "generateContent" in (getattr(item, "supported_actions", None) or [])
                }
            supported = await asyncio.to_thread(list_supported)
            availability = {model_id: model_id in supported for model_id in GEMINI_CHAT_MODELS}
        except Exception:
            pass
        finally:
            if client:
                client.close()
    return {"model": validate_chat_model("gemini", model), "models": GEMINI_CHAT_MODELS, "availability": availability}


@router.put("/chat-model")
async def set_chat_model(
    data: GeminiModelPreference,
    user: dict = Depends(require_authenticated_user),
):
    model = validate_chat_model("gemini", data.model)
    result = await users_collection.update_one(
        {"_id": _user_object_id(user)},
        {"$set": {"preferences.gemini_model": model}},
    )
    if result.matched_count != 1:
        raise HTTPException(status_code=401, detail="Authenticated user no longer exists.")
    return {"model": model}
