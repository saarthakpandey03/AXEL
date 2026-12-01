"""NVIDIA hosted image generation, with durable per-account quota slots."""
import base64
import binascii
from datetime import datetime, timedelta, timezone
from io import BytesIO
import logging
import time
from uuid import uuid4

import httpx
from fastapi import HTTPException
from motor.motor_asyncio import AsyncIOMotorGridFSBucket
from PIL import Image
from pymongo.errors import DuplicateKeyError

from backend.database.mongo import db, sessions_collection

MODEL = "black-forest-labs/flux.2-klein-4b"
ENDPOINT = f"https://ai.api.nvidia.com/v1/genai/{MODEL}"
EDIT_MODEL = MODEL
logger = logging.getLogger(__name__)
LIMIT = 10
LIMIT_MESSAGE = "You have reached your image-generation limit of 10 images per hour. Please wait before generating another image."
slots = db["image_generation_slots"]


def image_bucket():
    return AsyncIOMotorGridFSBucket(db, bucket_name="generated_images")


def now():
    return datetime.now(timezone.utc)


async def quota(user):
    current = now()
    active = await slots.find({"owner": user, "expires": {"$gt": current}}).to_list(LIMIT)
    used = sum(s["state"] == "complete" for s in active)
    reset = min((s["expires"] for s in active), default=None) if len(active) == LIMIT else None
    return {"used": used, "remaining": LIMIT - len(active), "limit": LIMIT,
            "server_time": current.timestamp(), "next_available": reset.replace(tzinfo=timezone.utc).timestamp() if reset else None}


async def reserve(user, ticket):
    current = now()
    for index in range(LIMIT):
        slot = f"{user}/{index}"
        slot_query = {"_id": slot, "owner": user, "expires": {"$lte": current}}
        try:
            await slots.update_one(slot_query,
                {"$set": {"owner": user, "ticket": ticket, "state": "pending",
                          "expires": current + timedelta(minutes=5)}}, upsert=True)
            return {"_id": slot, "owner": user, "ticket": ticket}
        except DuplicateKeyError:
            continue
    status = await quota(user)
    raise HTTPException(429, {"message": LIMIT_MESSAGE if status["used"] == LIMIT else
                              "Image generation slots are busy. Please retry shortly.", "quota": status})


async def render(prompt, key, aspect_ratio="1:1", image_size="1K"):
    if not key:
        raise HTTPException(503, "Add an NVIDIA API key in Settings → AI Providers or configure NVIDIA_API_KEY on the backend.")
    description = prompt.strip()
    if not description or len(description) > 9500:
        raise HTTPException(422, "Enter image instructions between 1 and 9500 characters.")
    if len(description.split()) < 15:
        description += ". Clear subject, balanced composition, lighting and detail appropriate to the requested style."
    dimensions = {
        "1:1": (1024, 1024), "2:3": (832, 1248), "3:2": (1248, 832),
        "3:4": (896, 1192), "4:3": (1192, 896), "4:5": (896, 1120),
        "5:4": (1120, 896), "9:16": (720, 1280), "16:9": (1280, 720),
        "21:9": (1344, 576),
    }
    width, height = dimensions.get(aspect_ratio, dimensions["1:1"])
    scale = {"512": 0.5, "1K": 1.0, "2K": 1.5, "4K": 2.0}.get(image_size, 1.0)
    width = max(512, round(width * scale / 64) * 64)
    height = max(512, round(height * scale / 64) * 64)
    return await _request_image({"prompt": description, "width": width, "height": height, "steps": 4}, key)


def _decode_image_response(response):
    try:
        artifact = response.json()["artifacts"][0]
        finish_reason = artifact.get("finishReason")
        if finish_reason == "CONTENT_FILTERED":
            raise HTTPException(422, "NVIDIA filtered this image request. Revise the prompt and retry.")
        if finish_reason != "SUCCESS":
            raise ValueError()
        data = base64.b64decode(artifact["base64"], validate=True)
        with Image.open(BytesIO(data)) as image:
            mime = Image.MIME[image.format]
            image.verify()
        if mime not in {"image/jpeg", "image/png", "image/webp"}:
            raise ValueError()
        return data, mime
    except HTTPException:
        raise
    except (IndexError, KeyError, TypeError, ValueError, OSError, binascii.Error):
        raise HTTPException(502, "NVIDIA returned no usable image. Try different instructions.") from None


async def _request_image(payload, key, operation="generate"):
    started = time.perf_counter()
    try:
        async with httpx.AsyncClient(timeout=110) as client:
            response = await client.post(ENDPOINT, headers={"Authorization": f"Bearer {key}", "Accept": "application/json"},
                json=payload)
    except httpx.TimeoutException:
        logger.warning("NVIDIA image request failed | operation=%s model=%s category=timeout duration_ms=%.1f", operation, MODEL, (time.perf_counter()-started)*1000)
        raise HTTPException(504, "NVIDIA timed out. Please retry.") from None
    except httpx.RequestError:
        logger.warning("NVIDIA image request failed | operation=%s model=%s category=network duration_ms=%.1f", operation, MODEL, (time.perf_counter()-started)*1000)
        raise HTTPException(502, "Could not reach NVIDIA. Please retry.") from None
    if response.status_code != 200:
        category = {401: "invalid_key", 402: "billing", 403: "permission", 404: "model_unavailable",
                    422: "request_rejected", 429: "provider_quota_or_rate_limit"}.get(response.status_code, "provider_error")
        logger.warning("NVIDIA image request failed | operation=%s model=%s status=%s category=%s duration_ms=%.1f",
                       operation, MODEL, response.status_code, category, (time.perf_counter()-started)*1000)
        detail = {401: "NVIDIA rejected the API key. Check the configured NVIDIA key.",
                  403: "The NVIDIA key lacks access to the image endpoint.",
                  402: "NVIDIA image credits are exhausted.", 429: "NVIDIA rate or quota limit reached. Check provider usage.",
                  404: "The hosted NVIDIA image model is unavailable.",
                  422: "NVIDIA rejected the image instructions."}.get(response.status_code, "NVIDIA could not complete this image request.")
        raise HTTPException(502 if response.status_code == 401 else response.status_code if response.is_error else 502, detail)
    return _decode_image_response(response)


async def edit(prompt, key, source):
    if not key:
        raise HTTPException(503, "Add an NVIDIA API key in Settings → AI Providers or configure NVIDIA_API_KEY on the backend.")
    description = prompt.strip()
    if not description or len(description) > 9500:
        raise HTTPException(422, "Enter image-edit instructions between 1 and 9500 characters.")
    if not source or len(source) > 12 * 1024 * 1024:
        raise HTTPException(413, "Image exceeds the 12 MB limit or is empty.")
    try:
        with Image.open(BytesIO(source)) as image:
            image.load()
            if image.width * image.height > 25_000_000:
                raise HTTPException(413, "Image dimensions exceed the 25-megapixel editing limit.")
            mime = Image.MIME.get(image.format)
            if mime not in {"image/jpeg", "image/png", "image/webp"}:
                raise HTTPException(415, "Upload a PNG, JPEG, or WebP image to edit.")
            if mime == "image/webp":
                converted = BytesIO()
                image.save(converted, format="PNG")
                source = converted.getvalue()
                mime = "image/png"
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(422, "The uploaded image is invalid or corrupted.") from None

    source_data_url = f"data:{mime};base64,{base64.b64encode(source).decode('ascii')}"
    description = (
        "Edit the supplied image according to these instructions. Preserve the original "
        "subject identity, framing, and every detail not explicitly asked to change. "
        + description
    )
    return await _request_image({"prompt": description, "image": [source_data_url], "steps": 4}, key, operation="edit")


async def _persist_generated_turn(user, session, prompt, request_id, user_message_id,
                                  assistant_message_id, image_url, created_at):
    query = {"_id": session, "owner_id": user, "ownership_verified": True}
    turn = [
        {"id": user_message_id, "role": "user", "content": prompt,
         "createdAt": created_at, "request_id": request_id},
        {"id": assistant_message_id, "role": "assistant", "content": "Image generated.",
         "createdAt": created_at, "request_id": request_id, "type": "image",
         "imageUrl": image_url, "provider": "nvidia", "model": MODEL},
    ]
    result = await sessions_collection.update_one(
        query,
        {"$push": {"history": {"$each": turn, "$slice": -20}},
         "$set": {"updated_at": created_at}},
    )
    if result.matched_count != 1:
        raise HTTPException(404, "Conversation not found.")


async def generate(user, session, prompt, key, aspect_ratio="1:1", image_size="1K",
                   user_message_id=None, assistant_message_id=None, request_id=None):
    ticket = uuid4().hex
    request_id = request_id or uuid4().hex
    user_message_id = user_message_id or uuid4().hex
    assistant_message_id = assistant_message_id or uuid4().hex
    slot = await reserve(user, ticket)
    stored = False
    history_saved = False
    try:
        data, mime = await render(prompt, key, aspect_ratio, image_size)
        image_url = f"/generated-images/{ticket}?session_id={session}"
        await image_bucket().upload_from_stream_with_id(ticket, ticket, data, metadata={
            "owner": user, "session": session, "mime": mime, "model": MODEL, "prompt": prompt,
            "operation": "generate", "request_id": request_id})
        stored = True
        completed = now()
        await _persist_generated_turn(
            user, session, prompt, request_id, user_message_id, assistant_message_id,
            image_url, completed,
        )
        history_saved = True
        result = await slots.update_one(slot, {"$set": {"state": "complete", "completed": completed,
                                                      "expires": completed + timedelta(hours=1)}})
        if not result.matched_count:
            raise HTTPException(503, "Image reservation expired. Please retry.")
    except Exception as exc:
        if history_saved:
            try:
                await sessions_collection.update_one(
                    {"_id": session, "owner_id": user, "ownership_verified": True},
                    {"$pull": {"history": {"request_id": request_id}}},
                )
            except Exception as error:
                logger.error("Failed to roll back image conversation history | exception_type=%s", type(error).__name__)
        await slots.delete_one({**slot, "state": "pending"})
        if stored:
            await image_bucket().delete(ticket)
        if isinstance(exc, HTTPException):
            raise HTTPException(exc.status_code, {"message": exc.detail, "quota": await quota(user)}) from None
        raise HTTPException(503, "Could not save the image. Check database availability and retry.") from None
    return {"status": "success", "image_url": image_url, "quota": await quota(user)}
