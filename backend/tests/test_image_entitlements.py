import unittest
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException

from backend.main import generate_image_endpoint, image_generation_eligibility
from backend.schemas.image import ImageGenerationRequest
from backend.services.image_entitlements import (
    IMAGE_FALLBACK_MESSAGE,
    normalize_plan,
    plan_allows_image_provider,
)


class ImageEntitlementTests(unittest.IsolatedAsyncioTestCase):
    def test_only_existing_nvidia_image_integration_is_entitled(self):
        for plan in ("free", "pro", "ultra"):
            self.assertTrue(plan_allows_image_provider(plan, "nvidia"))
            for provider in ("gemini", "groq", "openai"):
                self.assertFalse(plan_allows_image_provider(plan, provider))
        self.assertFalse(plan_allows_image_provider("unknown", "nvidia"))
        self.assertEqual(normalize_plan(None), "free")
        self.assertEqual(normalize_plan("Pro Plan"), "pro")

    async def test_eligibility_offers_nvidia_for_unsupported_selected_provider(self):
        with patch("backend.main.get_current_plan", new=AsyncMock(return_value="free")), \
             patch("backend.main.resolve_provider_keys", new=AsyncMock(return_value={
                 "nvidia": {"api_key": "configured-test-key"},
             })), \
             patch("backend.services.nvidia_images.quota", new=AsyncMock(return_value={
                 "used": 0, "remaining": 10, "limit": 10, "server_time": 1000, "next_available": None,
             })):
            result = await image_generation_eligibility(
                provider="gemini", user={"user_id": "user-a"}
            )

        self.assertFalse(result["allowed"])
        self.assertEqual(result["message"], IMAGE_FALLBACK_MESSAGE)
        self.assertTrue(result["alternative_available"])
        self.assertEqual(result["alternative_provider"], "nvidia")

    async def test_unknown_plan_is_denied_without_exposing_plan_data(self):
        with patch("backend.main.get_current_plan", new=AsyncMock(return_value="unknown")), \
             patch("backend.main.resolve_provider_keys", new=AsyncMock(return_value={
                 "nvidia": {"api_key": "configured-test-key"},
             })), \
             patch("backend.services.nvidia_images.quota", new=AsyncMock(return_value={
                 "used": 0, "remaining": 10, "limit": 10, "server_time": 1000, "next_available": None,
             })):
            result = await image_generation_eligibility(
                provider="nvidia", user={"user_id": "user-a"}
            )

        self.assertFalse(result["allowed"])
        self.assertEqual(result["code"], "IMAGE_PLAN_NOT_ELIGIBLE")
        self.assertEqual(result["message"], IMAGE_FALLBACK_MESSAGE)
        self.assertFalse(result["alternative_available"])
        self.assertNotIn("plan", result)

    async def test_nvidia_quota_exhaustion_is_reported_before_generation(self):
        quota = {"used": 10, "remaining": 0, "limit": 10, "server_time": 1000, "next_available": 2000}
        with patch("backend.main.get_current_plan", new=AsyncMock(return_value="free")), \
             patch("backend.main.resolve_provider_keys", new=AsyncMock(return_value={
                 "nvidia": {"api_key": "configured-test-key"},
             })), \
             patch("backend.services.nvidia_images.quota", new=AsyncMock(return_value=quota)):
            result = await image_generation_eligibility(
                provider="nvidia", user={"user_id": "user-a"}
            )

        self.assertFalse(result["allowed"])
        self.assertEqual(result["code"], "IMAGE_QUOTA_EXHAUSTED")
        self.assertEqual(result["message"], "You have reached your image-generation limit of 10 images per hour. Please wait before generating another image.")
        self.assertEqual(result["quota"], quota)

    async def test_nvidia_generation_uses_current_account_key(self):
        expected = {"status": "success", "image_url": "/generated-images/test"}
        with patch("backend.main.ensure_session_owner", new=AsyncMock()), \
             patch("backend.main.get_current_plan", new=AsyncMock(return_value="free")), \
             patch("backend.main.resolve_provider_keys", new=AsyncMock(return_value={
                 "nvidia": {"api_key": "personal-nvidia-key"},
             })), \
             patch("backend.services.nvidia_images.generate", new=AsyncMock(return_value=expected)) as generate:
            result = await generate_image_endpoint(
                ImageGenerationRequest(prompt="A cinematic mountain landscape at sunrise", provider="nvidia"),
                session_id="session-a",
                user={"user_id": "user-a"},
                x_request_id="request-a",
            )

        self.assertEqual(result, expected)
        self.assertEqual(generate.await_args.args[3], "personal-nvidia-key")

    async def test_backend_rejects_text_provider_without_calling_image_api(self):
        with patch("backend.main.ensure_session_owner", new=AsyncMock()), \
             patch("backend.main.get_current_plan", new=AsyncMock(return_value="free")), \
             patch("backend.main.resolve_provider_keys", new=AsyncMock(return_value={
                 "nvidia": {"api_key": "personal-nvidia-key"},
             })), \
             patch("backend.services.nvidia_images.quota", new=AsyncMock(return_value={
                 "used": 0, "remaining": 10, "limit": 10, "server_time": 1000, "next_available": None,
             })), \
             patch("backend.services.nvidia_images.generate", new=AsyncMock()) as generate:
            with self.assertRaises(HTTPException) as raised:
                await generate_image_endpoint(
                    ImageGenerationRequest(prompt="A cinematic mountain landscape at sunrise", provider="gemini"),
                    session_id="session-a",
                    user={"user_id": "user-a"},
                    x_request_id="request-a",
                )

        self.assertEqual(raised.exception.status_code, 403)
        self.assertEqual(raised.exception.detail["message"], IMAGE_FALLBACK_MESSAGE)
        self.assertTrue(raised.exception.detail["alternative_available"])
        generate.assert_not_awaited()


if __name__ == "__main__":
    unittest.main()
