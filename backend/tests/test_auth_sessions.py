"""Refresh-session expiry, rotation and revocation regression tests."""

import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch

from bson import ObjectId
from fastapi import HTTPException
from starlette.requests import Request
from starlette.responses import Response

from backend.auth import sessions
from backend.auth.router import _set_refresh_cookie, refresh_session


class RefreshSessionLifetimeTests(unittest.IsolatedAsyncioTestCase):
    async def test_new_session_has_30_day_idle_and_90_day_absolute_deadlines(self):
        with patch.object(sessions.refresh_sessions, "insert_one", new=AsyncMock()) as insert:
            token, expires_at = await sessions.create_refresh_session("user-1")

        record = insert.await_args.args[0]
        now = record["created_at"]
        self.assertAlmostEqual((expires_at - now).total_seconds(), timedelta(days=30).total_seconds(), delta=2)
        self.assertAlmostEqual((record["family_expires_at"] - now).total_seconds(), timedelta(days=90).total_seconds(), delta=2)
        self.assertNotEqual(record["token_hash"], token)
        self.assertNotIn("token", record)

    async def test_rotation_slides_idle_expiry_but_never_past_absolute_deadline(self):
        user_id = str(ObjectId())
        now = datetime.now(timezone.utc)
        created_at = (now - timedelta(days=10)).replace(tzinfo=None)
        legacy_absolute_deadline = created_at + timedelta(days=30)
        absolute_deadline = created_at.replace(tzinfo=timezone.utc) + timedelta(days=90)
        current = {"family_expires_at": legacy_absolute_deadline, "created_at": created_at}
        update = {}

        async def update_record(_query, changes, **_kwargs):
            update.update(changes)
            return {
                "user_id": user_id,
                "family_id": "family-1",
                "family_expires_at": absolute_deadline.replace(tzinfo=None),
                "expires_at": changes["$set"]["expires_at"].replace(tzinfo=None),
            }

        with patch.object(sessions.refresh_sessions, "find_one", new=AsyncMock(return_value=current)), \
             patch.object(sessions.refresh_sessions, "find_one_and_update", new=AsyncMock(side_effect=update_record)), \
             patch.object(sessions.users_collection, "find_one", new=AsyncMock(return_value={"email": "person@example.test"})), \
             patch.object(sessions, "create_access_token", return_value="access"):
            access_token, replacement, expires_at = await sessions.rotate_refresh_session("old-refresh-token")

        self.assertEqual(access_token, "access")
        self.assertTrue(replacement)
        self.assertLessEqual(expires_at, absolute_deadline)
        self.assertAlmostEqual((expires_at - now).total_seconds(), timedelta(days=30).total_seconds(), delta=2)
        self.assertEqual(update["$set"]["expires_at"], expires_at)
        self.assertEqual(update["$set"]["family_expires_at"], absolute_deadline)

    async def test_rotation_is_capped_at_absolute_deadline_near_day_90(self):
        user_id = str(ObjectId())
        now = datetime.now(timezone.utc)
        absolute_deadline = (now + timedelta(days=2)).replace(tzinfo=None)

        async def update_record(_query, changes, **_kwargs):
            return {
                "user_id": user_id,
                "family_id": "family-1",
                "family_expires_at": absolute_deadline.replace(tzinfo=timezone.utc),
                "expires_at": changes["$set"]["expires_at"],
            }

        with patch.object(sessions.refresh_sessions, "find_one", new=AsyncMock(return_value={"family_expires_at": absolute_deadline})), \
             patch.object(sessions.refresh_sessions, "find_one_and_update", new=AsyncMock(side_effect=update_record)), \
             patch.object(sessions.users_collection, "find_one", new=AsyncMock(return_value={"email": "person@example.test"})), \
             patch.object(sessions, "create_access_token", return_value="access"):
            _, _, expires_at = await sessions.rotate_refresh_session("rotated-refresh-token")

        self.assertLessEqual(expires_at, absolute_deadline.replace(tzinfo=timezone.utc))
        self.assertAlmostEqual((expires_at - now).total_seconds(), timedelta(days=2).total_seconds(), delta=2)

    async def test_expired_or_revoked_refresh_credential_is_rejected(self):
        with patch.object(sessions.refresh_sessions, "find_one", new=AsyncMock(return_value=None)) as find_one, \
             patch.object(sessions.refresh_sessions, "update_many", new=AsyncMock()) as update_many:
            with self.assertRaises(HTTPException) as raised:
                await sessions.rotate_refresh_session("expired-refresh-token")

        self.assertEqual(raised.exception.status_code, 401)
        self.assertEqual(find_one.await_count, 2)
        update_many.assert_not_awaited()

    def test_refresh_cookie_is_http_only_secure_and_persistent(self):
        request = Request({
            "type": "http",
            "method": "POST",
            "path": "/auth/refresh",
            "headers": [(b"origin", b"https://axel-henna.vercel.app")],
            "query_string": b"",
            "server": ("api.example.test", 443),
            "client": ("127.0.0.1", 12345),
            "scheme": "https",
        })
        response = Response()
        _set_refresh_cookie(response, request, "test-only-refresh-value", datetime.now(timezone.utc) + timedelta(days=30))
        cookie = response.headers["set-cookie"].lower()

        self.assertIn("httponly", cookie)
        self.assertIn("secure", cookie)
        self.assertIn("samesite=none", cookie)
        self.assertIn("partitioned", cookie)
        self.assertIn("max-age=", cookie)
        self.assertIn("expires=", cookie)

    async def test_invalid_refresh_clears_cookie_without_disabling_origin_check(self):
        request = Request({
            "type": "http",
            "method": "POST",
            "path": "/auth/refresh",
            "headers": [
                (b"origin", b"https://axel-henna.vercel.app"),
                (b"cookie", b"axel_refresh=expired"),
            ],
            "query_string": b"",
            "server": ("api.example.test", 443),
            "client": ("127.0.0.1", 12345),
            "scheme": "https",
        })
        response = Response()
        with patch("backend.auth.router.rotate_refresh_session", new=AsyncMock(side_effect=HTTPException(status_code=401))):
            result = await refresh_session(request, response)

        self.assertEqual(result.status_code, 401)
        cookie = result.headers["set-cookie"].lower()
        self.assertIn("max-age=0", cookie)
        self.assertIn("httponly", cookie)
        self.assertIn("secure", cookie)
        self.assertIn("partitioned", cookie)


if __name__ == "__main__":
    unittest.main()
