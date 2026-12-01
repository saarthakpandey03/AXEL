"""Opaque, rotating refresh sessions. Only token hashes are persisted."""

from datetime import datetime, timedelta, timezone
import hashlib
import secrets
import uuid

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import ReturnDocument

from backend.auth.security import create_access_token
from backend.database.mongo import db, users_collection

refresh_sessions = db["auth_refresh_sessions"]
REFRESH_TOKEN_DAYS = 14
SESSION_FAMILY_DAYS = 30


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


async def ensure_refresh_indexes() -> None:
    await refresh_sessions.create_index(
        "expires_at", expireAfterSeconds=0, name="auth_refresh_expiry_ttl"
    )
    await refresh_sessions.create_index(
        "family_id", name="auth_refresh_family"
    )


async def create_refresh_session(user_id: str, family_id: str | None = None, family_expires_at=None):
    now = datetime.now(timezone.utc)
    family_id = family_id or uuid.uuid4().hex
    family_expires_at = family_expires_at or now + timedelta(days=SESSION_FAMILY_DAYS)
    expires_at = min(now + timedelta(days=REFRESH_TOKEN_DAYS), family_expires_at)
    token = secrets.token_urlsafe(48)
    await refresh_sessions.insert_one({
        "_id": uuid.uuid4().hex,
        "user_id": str(user_id),
        "token_hash": _token_hash(token),
        "family_id": family_id,
        "family_expires_at": family_expires_at,
        "created_at": now,
        "expires_at": expires_at,
        "revoked": False,
        "recent_token_hashes": [],
    })
    return token, expires_at


async def issue_auth_tokens(user: dict):
    user_id = str(user["_id"])
    refresh_token, expires_at = await create_refresh_session(user_id)
    access_token = create_access_token({"user_id": user_id, "email": user["email"]})
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "refresh_expires_at": expires_at,
    }


async def rotate_refresh_session(refresh_token: str):
    if not refresh_token or len(refresh_token) > 256:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session refresh is invalid. Please sign in again.")
    now = datetime.now(timezone.utc)
    token_hash = _token_hash(refresh_token)
    current = await refresh_sessions.find_one(
        {"token_hash": token_hash, "revoked": False, "expires_at": {"$gt": now}},
        {"family_expires_at": 1},
    )
    next_token = secrets.token_urlsafe(48)
    next_hash = _token_hash(next_token)
    record = None
    if current:
        expires_at = min(now + timedelta(days=REFRESH_TOKEN_DAYS), current["family_expires_at"])
        record = await refresh_sessions.find_one_and_update(
            {"token_hash": token_hash, "revoked": False, "expires_at": {"$gt": now}},
            {
                "$set": {
                    "token_hash": next_hash,
                    "last_rotated_at": now,
                    "expires_at": expires_at,
                },
                "$push": {"recent_token_hashes": {"$each": [token_hash], "$slice": -8}},
            },
            return_document=ReturnDocument.AFTER,
        )
    if not record:
        stale = await refresh_sessions.find_one(
            {"$or": [{"token_hash": token_hash}, {"recent_token_hashes": token_hash}]},
            {"family_id": 1},
        )
        if stale:
            # Reuse of a rotated credential revokes every session in its family.
            await refresh_sessions.update_many(
                {"family_id": stale["family_id"], "revoked": False},
                {"$set": {"revoked": True, "reuse_detected_at": now}},
            )
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session refresh is invalid. Please sign in again.")

    try:
        user = await users_collection.find_one({"_id": ObjectId(record["user_id"])})
    except Exception:
        user = None
    if not user or record["family_expires_at"] <= now:
        await refresh_sessions.update_many(
            {"family_id": record["family_id"], "revoked": False},
            {"$set": {"revoked": True, "revoked_at": now}},
        )
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session refresh is invalid. Please sign in again.")

    expires_at = record["expires_at"]
    access_token = create_access_token({"user_id": record["user_id"], "email": user["email"]})
    return access_token, next_token, expires_at


async def revoke_refresh_session(refresh_token: str | None) -> None:
    if not refresh_token or len(refresh_token) > 256:
        return
    now = datetime.now(timezone.utc)
    record = await refresh_sessions.find_one_and_update(
        {"$or": [{"token_hash": _token_hash(refresh_token)}, {"recent_token_hashes": _token_hash(refresh_token)}], "revoked": False},
        {"$set": {"revoked": True, "revoked_at": now}},
        return_document=ReturnDocument.AFTER,
    )
    if record:
        await refresh_sessions.update_many(
            {"family_id": record["family_id"], "revoked": False},
            {"$set": {"revoked": True, "revoked_at": now}},
        )
