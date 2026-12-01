"""Backend-enforced per-conversation free response allowances."""

from datetime import datetime, timezone

from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError

from backend.database.mongo import sessions_collection

FREE_RESPONSE_LIMIT = 10
_PROVIDERS = {"gemini", "groq", "openai", "nvidia"}


def _usage_path(provider: str) -> str:
    if provider not in _PROVIDERS:
        raise HTTPException(status_code=400, detail="Unsupported provider.")
    return f"usage.{provider}"


def _exhausted(provider: str) -> HTTPException:
    return HTTPException(
        status_code=429,
        detail={
            "code": "FREE_USAGE_EXHAUSTED",
            "message": "Free messages used up. Add your own API key to continue with this provider.",
            "free_limit": FREE_RESPONSE_LIMIT,
            "free_used": FREE_RESPONSE_LIMIT,
            "free_remaining": 0,
            "required_provider": provider,
            "requires_api_key": True,
        },
    )


async def ensure_session_owner(session_id: str, user_id: str) -> None:
    """Create a new owned session or verify an existing session without claiming legacy data."""
    if not session_id or not user_id:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    try:
        now = datetime.now(timezone.utc)
        result = await sessions_collection.update_one(
            {"_id": session_id, "owner_id": user_id},
            {"$setOnInsert": {
                "owner_id": user_id,
                "ownership_verified": True,
                "ownership_verified_at": now,
                "active_collection": None,
                "loaded_collections": [],
                "history": [],
                "usage": {
                    "gemini": {"free_limit": FREE_RESPONSE_LIMIT, "free_used": 0, "free_reserved": 0, "completed_request_ids": []},
                    "groq": {"free_limit": FREE_RESPONSE_LIMIT, "free_used": 0, "free_reserved": 0, "completed_request_ids": []},
                    "openai": {"free_limit": FREE_RESPONSE_LIMIT, "free_used": 0, "free_reserved": 0, "completed_request_ids": []},
                    "nvidia": {"free_limit": FREE_RESPONSE_LIMIT, "free_used": 0, "free_reserved": 0, "completed_request_ids": []},
                },
                "created_at": now,
            }},
            upsert=True,
        )
    except DuplicateKeyError:
        # A duplicate _id means this session already exists but is owned by
        # someone else or has no trustworthy owner. Never bind it to this user.
        raise HTTPException(status_code=404, detail="Conversation not found.") from None

    if result.upserted_id is None and result.matched_count != 1:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    if result.upserted_id is None:
        verified = await sessions_collection.find_one(
            {"_id": session_id, "owner_id": user_id, "ownership_verified": True},
            {"_id": 1},
        )
        if not verified:
            raise HTTPException(status_code=404, detail="Conversation not found.")


async def require_owned_session(session_id: str, user_id: str) -> None:
    """Verify an existing session without creating one, for read/download routes."""
    if not session_id or not user_id:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    session = await sessions_collection.find_one(
        {"_id": session_id, "owner_id": user_id, "ownership_verified": True},
        {"_id": 1},
    )
    if not session:
        raise HTTPException(status_code=404, detail="Conversation not found.")


async def get_usage(session_id: str, user_id: str, provider: str, personal_key: bool) -> dict:
    await ensure_session_owner(session_id, user_id)
    session = await sessions_collection.find_one(
        {"_id": session_id, "owner_id": user_id, "ownership_verified": True},
        {f"{_usage_path(provider)}": 1},
    ) or {}
    usage = (session.get("usage") or {}).get(provider) or {}
    limit = int(usage.get("free_limit", FREE_RESPONSE_LIMIT))
    used = int(usage.get("free_used", 0))
    return {
        "provider": provider,
        "using_personal_key": personal_key,
        "free_limit": limit,
        "free_used": used,
        "free_remaining": max(0, limit - used),
        "free_limit_reached": not personal_key and used >= limit,
    }


async def reserve_free_response(session_id: str, user_id: str, provider: str, request_id: str) -> bool:
    """Atomically reserve one developer-key response. Returns False for BYOK."""
    await ensure_session_owner(session_id, user_id)
    base = _usage_path(provider)
    reservation = f"{base}.reservations.{request_id}"
    result = await sessions_collection.update_one(
        {
            "_id": session_id,
            "owner_id": user_id,
            "ownership_verified": True,
            f"{base}.completed_request_ids": {"$ne": request_id},
            reservation: {"$exists": False},
            "$expr": {
                "$lt": [
                    {"$add": [{"$ifNull": [f"${base}.free_used", 0]}, {"$ifNull": [f"${base}.free_reserved", 0]}]},
                    FREE_RESPONSE_LIMIT,
                ]
            },
        },
        {"$inc": {f"{base}.free_reserved": 1}, "$set": {reservation: datetime.now(timezone.utc)}},
    )
    if result.modified_count != 1:
        state = await get_usage(session_id, user_id, provider, personal_key=False)
        if state["free_limit_reached"]:
            raise _exhausted(provider)
        raise HTTPException(status_code=409, detail={"code": "DUPLICATE_REQUEST", "message": "This message is already being processed."})
    return True


async def finalize_free_response(session_id: str, user_id: str, provider: str, request_id: str) -> None:
    base = _usage_path(provider)
    reservation = f"{base}.reservations.{request_id}"
    await sessions_collection.update_one(
        {"_id": session_id, "owner_id": user_id, "ownership_verified": True, reservation: {"$exists": True}},
        {
            "$inc": {f"{base}.free_used": 1, f"{base}.free_reserved": -1},
            "$unset": {reservation: ""},
            "$push": {f"{base}.completed_request_ids": {"$each": [request_id], "$slice": -100}},
        },
    )


async def release_free_response(session_id: str, user_id: str, provider: str, request_id: str) -> None:
    base = _usage_path(provider)
    reservation = f"{base}.reservations.{request_id}"
    await sessions_collection.update_one(
        {"_id": session_id, "owner_id": user_id, "ownership_verified": True, reservation: {"$exists": True}},
        {"$inc": {f"{base}.free_reserved": -1}, "$unset": {reservation: ""}},
    )
