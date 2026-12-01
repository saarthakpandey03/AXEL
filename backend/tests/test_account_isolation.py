"""Regression tests for fail-closed session and vector ownership boundaries."""

import copy
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError
from bson import ObjectId

from backend.core import session as session_store
from backend.core import usage
from backend.core import provider_keys
from backend.database.vectorDB import owner_session_filter
from backend.services import nvidia_images
from backend.payment import service as payment_service
from backend.main import get_attachment, get_generated_image, list_conversations, message as message_endpoint
from backend.schemas.chat import MessageRequest


class FakeSessions:
    def __init__(self):
        self.documents = {}

    async def update_one(self, query, update, upsert=False):
        session_id = query["_id"]
        owner_id = query["owner_id"]
        document = self.documents.get(session_id)
        if document is not None:
            if document.get("owner_id") != owner_id:
                if upsert:
                    raise DuplicateKeyError("duplicate session id")
                return SimpleNamespace(matched_count=0, upserted_id=None)
            return SimpleNamespace(matched_count=1, upserted_id=None)
        if not upsert:
            return SimpleNamespace(matched_count=0, upserted_id=None)
        document = {"_id": session_id, "owner_id": owner_id}
        document.update(copy.deepcopy(update.get("$setOnInsert", {})))
        self.documents[session_id] = document
        return SimpleNamespace(matched_count=0, upserted_id=session_id)

    async def find_one(self, query, projection=None):
        document = self.documents.get(query.get("_id"))
        if not document:
            return None
        if any(document.get(key) != value for key, value in query.items()):
            return None
        if not projection:
            return copy.deepcopy(document)
        return {key: copy.deepcopy(value) for key, value in document.items() if projection.get(key)}


class FakeUsers:
    def __init__(self, documents):
        self.documents = documents
        self.queries = []

    async def find_one(self, query, projection=None):
        self.queries.append(query)
        return copy.deepcopy(self.documents.get(query.get("_id")))


class FakeSlotCursor:
    def __init__(self, slots, query):
        self.slots = slots
        self.query = query

    async def to_list(self, limit):
        owner = self.query["owner"]
        expires_after = self.query["expires"]["$gt"]
        return [slot for slot in self.slots if slot["owner"] == owner and slot["expires"] > expires_after][:limit]


class FakeSlots:
    def __init__(self, slots):
        self.documents = slots

    def find(self, query):
        return FakeSlotCursor(self.documents, query)


class FakeSessionUpdates:
    def __init__(self):
        self.query = None
        self.update = None

    async def update_one(self, query, update):
        self.query = query
        self.update = update
        return SimpleNamespace(matched_count=1)


class FakeConversationCursor:
    def __init__(self, documents):
        self.documents = documents

    def sort(self, *_args):
        return self

    def limit(self, *_args):
        return self

    async def to_list(self, length):
        return copy.deepcopy(self.documents[:length])


class FakeConversationCollection:
    def __init__(self, documents):
        self.documents = documents
        self.query = None

    def find(self, query, _projection):
        self.query = query
        return FakeConversationCursor(self.documents)


class AccountIsolationTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.fake = FakeSessions()
        self.usage_patch = patch.object(usage, "sessions_collection", self.fake)
        self.session_patch = patch.object(session_store, "sessions_collection", self.fake)
        self.usage_patch.start()
        self.session_patch.start()
        self.addCleanup(self.usage_patch.stop)
        self.addCleanup(self.session_patch.stop)

    async def test_new_session_is_bound_to_authenticated_user(self):
        await usage.ensure_session_owner("chat-a", "user-a")
        self.assertEqual(self.fake.documents["chat-a"]["owner_id"], "user-a")
        self.assertTrue(self.fake.documents["chat-a"]["ownership_verified"])
        with self.assertRaises(HTTPException) as raised:
            await usage.ensure_session_owner("chat-a", "user-b")
        self.assertEqual(raised.exception.status_code, 404)
        self.assertEqual(self.fake.documents["chat-a"]["owner_id"], "user-a")

    async def test_ownerless_legacy_session_is_not_claimed(self):
        legacy = {"_id": "legacy", "history": [{"role": "user", "content": "private"}]}
        self.fake.documents["legacy"] = copy.deepcopy(legacy)
        with self.assertRaises(HTTPException) as raised:
            await usage.ensure_session_owner("legacy", "user-b")
        self.assertEqual(raised.exception.status_code, 404)
        self.assertEqual(self.fake.documents["legacy"], legacy)

    async def test_historical_owner_field_without_provenance_is_not_trusted(self):
        historical = {"_id": "historical", "owner_id": "user-a", "history": [{"content": "private"}]}
        self.fake.documents["historical"] = copy.deepcopy(historical)
        with self.assertRaises(HTTPException) as raised:
            await usage.ensure_session_owner("historical", "user-a")
        self.assertEqual(raised.exception.status_code, 404)
        self.assertEqual(self.fake.documents["historical"], historical)

    async def test_history_and_attachment_metadata_require_matching_owner(self):
        self.fake.documents["chat-a"] = {
            "_id": "chat-a", "owner_id": "user-a",
            "ownership_verified": True,
            "history": [{"role": "user", "content": "Account A message"}],
            "attachments": {"file-a": {"id": "file-a", "name": "private.pdf"}},
        }
        self.assertEqual(await session_store.get_history("chat-a", "user-a"), self.fake.documents["chat-a"]["history"])
        self.assertEqual(await session_store.get_history("chat-a", "user-b"), [])
        self.assertEqual(await session_store.get_attachment_metadata("chat-a", "file-a", "user-b"), None)

    async def test_read_route_ownership_check_does_not_create_or_claim_a_session(self):
        self.fake.documents["chat-a"] = {"_id": "chat-a", "owner_id": "user-a", "ownership_verified": True}
        with self.assertRaises(HTTPException) as raised:
            await usage.require_owned_session("chat-a", "user-b")
        self.assertEqual(raised.exception.status_code, 404)
        self.assertEqual(self.fake.documents["chat-a"]["owner_id"], "user-a")
        self.assertNotIn("missing", self.fake.documents)

    async def test_cross_account_message_and_file_routes_return_not_found(self):
        self.fake.documents["chat-a"] = {
            "_id": "chat-a", "owner_id": "user-a",
            "ownership_verified": True,
            "attachments": {},
        }
        with self.assertRaises(HTTPException) as chat_error:
            await message_endpoint(
                MessageRequest(message="hello", provider="gemini"),
                "chat-a", {"user_id": "user-b"}, None, "application/json",
            )
        self.assertEqual(chat_error.exception.status_code, 404)

        with self.assertRaises(HTTPException) as attachment_error:
            await get_attachment("5d0e66a0-56fb-4a9e-87f3-31e4f4cdcd4b", "chat-a", {"user_id": "user-b"})
        self.assertEqual(attachment_error.exception.status_code, 404)

        with self.assertRaises(HTTPException) as image_error:
            await get_generated_image("image-a", "chat-a", {"user_id": "user-b"})
        self.assertEqual(image_error.exception.status_code, 404)

    async def test_usage_is_conversation_scoped(self):
        await usage.ensure_session_owner("chat-a", "user-a")
        await usage.ensure_session_owner("chat-b", "user-b")
        usage_a = await usage.get_usage("chat-a", "user-a", "gemini", personal_key=False)
        usage_b = await usage.get_usage("chat-b", "user-b", "gemini", personal_key=False)
        self.assertEqual(usage_a["free_used"], 0)
        self.assertEqual(usage_b["free_used"], 0)
        with self.assertRaises(HTTPException):
            await usage.get_usage("chat-a", "user-b", "gemini", personal_key=False)

    async def test_rag_filter_requires_both_owner_and_session(self):
        self.assertEqual(
            owner_session_filter("chat-a", "user-a"),
            {"$and": [{"session_id": "chat-a"}, {"owner_id": "user-a"}]},
        )
        with self.assertRaises(ValueError):
            owner_session_filter("chat-a", "")

    async def test_provider_key_lookup_is_scoped_to_jwt_user_id(self):
        user_a, user_b = ObjectId(), ObjectId()
        fake_users = FakeUsers({
            user_a: {"_id": user_a, "provider_api_keys": {"gemini": {"ciphertext": "a-ciphertext"}}},
            user_b: {"_id": user_b, "provider_api_keys": {"groq": {"ciphertext": "b-ciphertext"}}},
        })
        with patch.object(provider_keys, "users_collection", fake_users):
            keys_a = await provider_keys._user_key_record(str(user_a))
            keys_b = await provider_keys._user_key_record(str(user_b))
        self.assertEqual(keys_a, {"gemini": {"ciphertext": "a-ciphertext"}})
        self.assertEqual(keys_b, {"groq": {"ciphertext": "b-ciphertext"}})
        self.assertEqual(fake_users.queries, [{"_id": user_a}, {"_id": user_b}])

    async def test_provider_key_status_never_returns_ciphertext(self):
        encrypted = "ciphertext-must-not-leave-the-backend"
        with patch.object(provider_keys, "_user_key_record", return_value={
            "gemini": {"ciphertext": encrypted},
        }):
            status = await provider_keys.get_provider_key_status("user-a")
        self.assertTrue(status["providers"]["gemini"]["configured"])
        self.assertNotIn(encrypted, repr(status))

    async def test_payment_order_verification_is_bound_to_user_and_plan(self):
        fake_client = SimpleNamespace(
            order=SimpleNamespace(fetch=lambda _order_id: {"notes": {"user_id": "user-a", "plan": "pro"}}),
            utility=SimpleNamespace(verify_payment_signature=lambda _signature: None),
        )
        with patch.object(payment_service, "client", fake_client):
            result = payment_service.verify_plan_payment(
                plan="pro", razorpay_payment_id="pay-a", razorpay_order_id="order-a",
                razorpay_signature="signature", user_id="user-a",
            )
            self.assertTrue(result["success"])
            with self.assertRaises(ValueError):
                payment_service.verify_plan_payment(
                    plan="pro", razorpay_payment_id="pay-a", razorpay_order_id="order-a",
                    razorpay_signature="signature", user_id="user-b",
                )

    async def test_image_generation_quota_is_scoped_to_each_owner(self):
        current = nvidia_images.now()
        fake_slots = FakeSlots([
            {"owner": "user-a", "expires": current + nvidia_images.timedelta(minutes=2), "state": "complete"},
            {"owner": "user-b", "expires": current + nvidia_images.timedelta(minutes=2), "state": "pending"},
        ])
        with patch.object(nvidia_images, "slots", fake_slots):
            quota_a = await nvidia_images.quota("user-a")
            quota_b = await nvidia_images.quota("user-b")
        self.assertEqual(quota_a["used"], 1)
        self.assertEqual(quota_b["used"], 0)
        self.assertEqual(quota_a["remaining"], 9)
        self.assertEqual(quota_b["remaining"], 9)

    async def test_nvidia_image_edit_sends_uploaded_image_to_supported_flux_model(self):
        from io import BytesIO
        import base64
        from PIL import Image

        source = BytesIO()
        Image.new("RGB", (24, 24), color="white").save(source, format="PNG")
        captured = {}

        async def fake_request(payload, _key, operation="generate"):
            captured.update(payload)
            captured["operation"] = operation
            return b"validated-output-image", "image/png"

        with patch.object(nvidia_images, "_request_image", fake_request):
            result = await nvidia_images.edit("Make the background black", "test-key", source.getvalue())

        self.assertEqual(result, (b"validated-output-image", "image/png"))
        self.assertEqual(captured["operation"], "edit")
        self.assertIn("data:image/png;base64,", captured["image"][0])
        image_b64 = captured["image"][0].split(",", 1)[1]
        self.assertEqual(base64.b64decode(image_b64), source.getvalue())
        self.assertIn("background black", captured["prompt"])

    async def test_nvidia_generated_image_is_persisted_in_owned_conversation_history(self):
        from datetime import datetime, timezone

        fake_sessions = FakeSessionUpdates()
        created = datetime.now(timezone.utc)
        with patch.object(nvidia_images, "sessions_collection", fake_sessions):
            await nvidia_images._persist_generated_turn(
                "user-a", "chat-a", "Generate a motorcycle", "request-1",
                "user-message-1", "assistant-message-1",
                "/generated-images/image-1?session_id=chat-a", created,
            )

        self.assertEqual(fake_sessions.query, {
            "_id": "chat-a", "owner_id": "user-a", "ownership_verified": True,
        })
        turn = fake_sessions.update["$push"]["history"]["$each"]
        self.assertEqual([message["role"] for message in turn], ["user", "assistant"])
        self.assertEqual(turn[0]["id"], "user-message-1")
        self.assertEqual(turn[1]["id"], "assistant-message-1")
        self.assertEqual(turn[1]["type"], "image")
        self.assertEqual(turn[1]["content"], "Image generated.")
        self.assertEqual(turn[1]["imageUrl"], "/generated-images/image-1?session_id=chat-a")
        self.assertEqual(fake_sessions.update["$push"]["history"]["$slice"], -20)

    async def test_persisted_image_url_is_returned_when_reopening_conversation(self):
        collection = FakeConversationCollection([{
            "_id": "chat-a", "owner_id": "user-a", "ownership_verified": True,
            "history": [
                {"id": "user-1", "role": "user", "content": "Generate a mountain image"},
                {"id": "assistant-1", "role": "assistant", "content": "Generate a mountain image",
                 "type": "image", "imageUrl": "/generated-images/image-1?session_id=chat-a"},
            ],
        }])
        with patch("backend.main.sessions_collection", collection):
            response = SimpleNamespace(headers={})
            result = await list_conversations(response, {"user_id": "user-a"})

        assistant = result["conversations"][0]["messages"][1]
        self.assertEqual(assistant["type"], "image")
        self.assertEqual(assistant["imageUrl"], "/generated-images/image-1?session_id=chat-a")
        self.assertEqual(collection.query["owner_id"], "user-a")

    async def test_nvidia_generation_respects_supported_ratio_and_size(self):
        captured = {}

        async def fake_request(payload, _key):
            captured.update(payload)
            return b"image", "image/jpeg"

        with patch.object(nvidia_images, "_request_image", fake_request):
            await nvidia_images.render("A cinematic mountain landscape", "test-key", "16:9", "2K")
        self.assertEqual(captured["width"], 1920)
        self.assertEqual(captured["height"], 1088)


if __name__ == "__main__":
    unittest.main()
