"""Trusted plan and provider checks for image generation."""

from bson import ObjectId
from fastapi import HTTPException

from backend.database.mongo import users_collection


IMAGE_FALLBACK_MESSAGE = (
    "Image generation with your current assistant isn't available on your plan. Upgrade your plan to unlock this feature, or switch to NVIDIA to generate images."
)

# NVIDIA is the only provider with an implemented image-generation endpoint.
# Its existing authenticated access is governed by the per-account rolling
# quota, so preserve that access across AXEL's currently defined plan tiers.
PLAN_IMAGE_PROVIDERS = {
    "free": frozenset({"nvidia"}),
    "pro": frozenset({"nvidia"}),
    "ultra": frozenset({"nvidia"}),
}


def normalize_plan(value):
    if not value:
        return "free"
    if isinstance(value, dict):
        value = value.get("id") or value.get("name") or ""
    return str(value).strip().lower().removesuffix(" plan")


def plan_allows_image_provider(plan, provider):
    return provider in PLAN_IMAGE_PROVIDERS.get(normalize_plan(plan), ())


async def get_current_plan(user_id):
    try:
        object_id = ObjectId(str(user_id))
    except Exception as error:
        raise HTTPException(status_code=401, detail="Invalid authenticated user.") from error

    account = await users_collection.find_one({"_id": object_id}, {"plan": 1})
    if account is None:
        raise HTTPException(status_code=401, detail="Authenticated user no longer exists.")
    return normalize_plan(account.get("plan"))
