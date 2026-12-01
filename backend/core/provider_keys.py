"""Encrypted, user-scoped provider API key resolution."""

import os
from datetime import datetime, timezone

from bson import ObjectId
from cryptography.fernet import Fernet, InvalidToken
from dotenv import load_dotenv
from fastapi import HTTPException

from backend.database.mongo import users_collection

# Load the backend .env before any request resolves an encryption key. Render
# supplies this value through its process environment, which load_dotenv leaves intact.
load_dotenv()

PROVIDERS = ("gemini", "groq", "openai", "nvidia")
ENV_KEY_NAMES = {
    "gemini": "GEMINI_API_KEY",
    "groq": "GROQ_API_KEY",
    "openai": "OPENAI_API_KEY",
    "nvidia": "NVIDIA_API_KEY",
}


def _fernet() -> Fernet:
    secret = os.getenv("API_KEY_ENCRYPTION_SECRET", "").strip()
    if not secret:
        raise HTTPException(
            status_code=503,
            detail="Personal API key storage is not configured on the server.",
        )
    try:
        return Fernet(secret.encode("ascii"))
    except (ValueError, UnicodeEncodeError) as error:
        raise HTTPException(
            status_code=503,
            detail="Personal API key encryption is misconfigured on the server.",
        ) from error


def encryption_storage_status() -> dict[str, str | bool]:
    """Return diagnostics that are safe to log and expose as status metadata."""
    exists = bool(os.getenv("API_KEY_ENCRYPTION_SECRET", "").strip())
    try:
        _fernet()
        return {"variable_present": exists, "initialized": True, "category": "ready"}
    except HTTPException as error:
        category = "missing" if not exists else "invalid"
        return {"variable_present": exists, "initialized": False, "category": category}


def encryption_storage_available() -> bool:
    return bool(encryption_storage_status()["initialized"])


def _object_id(user_id: str) -> ObjectId:
    try:
        return ObjectId(user_id)
    except Exception as error:
        raise HTTPException(status_code=401, detail="Invalid authenticated user.") from error


def _decrypt(ciphertext: str) -> str:
    try:
        return _fernet().decrypt(ciphertext.encode("ascii")).decode("utf-8")
    except InvalidToken as error:
        raise HTTPException(
            status_code=503,
            detail="A saved provider key cannot be decrypted. Check API_KEY_ENCRYPTION_SECRET.",
        ) from error


async def _user_key_record(user_id: str) -> dict:
    record = await users_collection.find_one(
        {"_id": _object_id(user_id)},
        {"provider_api_keys": 1},
    )
    if record is None:
        raise HTTPException(status_code=401, detail="Authenticated user no longer exists.")
    return record.get("provider_api_keys") or {}


async def resolve_provider_keys(user_id: str) -> dict:
    """Resolve both keys in one user-scoped lookup; personal keys always win."""
    stored = await _user_key_record(user_id)
    resolved = {}
    cipher = None
    for provider in PROVIDERS:
        entry = stored.get(provider) or {}
        ciphertext = entry.get("ciphertext")
        personal = bool(ciphertext)
        if personal:
            if cipher is None:
                cipher = _fernet()
            try:
                key = cipher.decrypt(ciphertext.encode("ascii")).decode("utf-8")
            except (InvalidToken, ValueError, UnicodeEncodeError) as error:
                raise HTTPException(
                    status_code=503,
                    detail=f"The saved {provider.title()} key cannot be decrypted. Check API_KEY_ENCRYPTION_SECRET.",
                ) from error
        else:
            key = os.getenv(ENV_KEY_NAMES[provider]) or None
        resolved[provider] = {
            "api_key": key,
            "personal": personal,
            "updated_at": entry.get("updated_at"),
        }
    return resolved


async def get_provider_key_status(user_id: str) -> dict:
    stored = await _user_key_record(user_id)
    status = {}
    for provider in PROVIDERS:
        entry = stored.get(provider) or {}
        updated = entry.get("updated_at")
        if isinstance(updated, datetime) and updated.tzinfo is None:
            updated = updated.replace(tzinfo=timezone.utc)
        status[provider] = {
            "configured": bool(entry.get("ciphertext")),
            "default_configured": bool(os.getenv(ENV_KEY_NAMES[provider])),
            "updated_at": updated.astimezone(timezone.utc).isoformat()
            if isinstance(updated, datetime)
            else None,
        }
    return {"providers": status, "storage_available": encryption_storage_available()}


async def save_provider_key(user_id: str, provider: str, api_key: str) -> dict:
    if provider not in PROVIDERS:
        raise HTTPException(status_code=404, detail="Unsupported provider.")
    key = api_key.strip()
    if len(key) < 8 or len(key) > 4096 or any(char.isspace() for char in key):
        raise HTTPException(status_code=422, detail="Enter a valid API key value.")
    token = _fernet().encrypt(key.encode("utf-8")).decode("ascii")
    updated_at = datetime.now(timezone.utc)
    result = await users_collection.update_one(
        {"_id": _object_id(user_id)},
        {"$set": {f"provider_api_keys.{provider}": {
            "ciphertext": token,
            "updated_at": updated_at,
        }}},
    )
    if result.matched_count != 1:
        raise HTTPException(status_code=401, detail="Authenticated user no longer exists.")
    return {"configured": True, "updated_at": updated_at.isoformat()}


async def remove_provider_key(user_id: str, provider: str) -> None:
    if provider not in PROVIDERS:
        raise HTTPException(status_code=404, detail="Unsupported provider.")
    result = await users_collection.update_one(
        {"_id": _object_id(user_id)},
        {"$unset": {f"provider_api_keys.{provider}": ""}},
    )
    if result.matched_count != 1:
        raise HTTPException(status_code=401, detail="Authenticated user no longer exists.")


def create_gemini_client(api_key: str):
    from google import genai
    from google.genai import types

    return genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(
            timeout=90_000,
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    )


def create_groq_client(api_key: str):
    from openai import OpenAI

    return OpenAI(api_key=api_key, base_url="https://api.groq.com/openai/v1")


def create_openai_client(api_key: str):
    from openai import OpenAI
    return OpenAI(api_key=api_key, timeout=90, max_retries=0)


def create_nvidia_client(api_key: str):
    from openai import OpenAI
    return OpenAI(api_key=api_key, base_url="https://integrate.api.nvidia.com/v1", timeout=90, max_retries=0)


def safe_provider_error(provider: str, error: Exception) -> HTTPException:
    """Convert SDK failures to useful messages without echoing raw SDK data."""
    status_code = None
    for candidate in (
        getattr(error, "status_code", None),
        getattr(error, "code", None),
        getattr(getattr(error, "response", None), "status_code", None),
    ):
        try:
            if candidate is not None:
                status_code = int(candidate)
                break
        except (TypeError, ValueError):
            continue

    label = {"gemini": "Gemini", "groq": "Groq", "openai": "OpenAI", "nvidia": "NVIDIA"}.get(provider, "AI")
    if status_code == 401:
        return HTTPException(400, f"The saved {label} API key was rejected. Update it or remove it to use AXEL's default key.")
    if status_code == 403:
        return HTTPException(403, f"The saved {label} API key does not have permission for this request.")
    if status_code == 402:
        return HTTPException(402, f"The {label} provider reports a billing issue for this API key.")
    if status_code == 429:
        return HTTPException(429, f"The {label} API key reached its quota or rate limit. Try again later.")
    if status_code in {400, 404, 422}:
        return HTTPException(400, f"The selected model or request is not available for this {label} API key.")
    return HTTPException(502, f"The {label} provider is temporarily unavailable. Check your key and try again.")
