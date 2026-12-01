import unittest
from unittest.mock import patch

from backend.security.url_validation import UnsafeRemoteURL, validate_public_http_url
from backend.security.rate_limit import FixedWindowRateLimiter


class PublicURLValidationTests(unittest.TestCase):
    def test_rejects_loopback_and_link_local_addresses(self):
        for url in ("http://127.0.0.1/", "http://[::1]/", "http://169.254.169.254/latest/meta-data/", "http://10.0.0.2/"):
            with self.subTest(url=url), self.assertRaises(UnsafeRemoteURL):
                validate_public_http_url(url)

    def test_rejects_non_http_schemes_and_userinfo(self):
        for url in ("file:///etc/passwd", "ftp://example.com/file", "https://user:pass@example.com/"):
            with self.subTest(url=url), self.assertRaises(UnsafeRemoteURL):
                validate_public_http_url(url)

    def test_rejects_nonstandard_ports(self):
        with self.assertRaises(UnsafeRemoteURL):
            validate_public_http_url("https://example.com:8443/")

    @patch("backend.security.url_validation.socket.getaddrinfo")
    def test_accepts_public_dns_host(self, resolve):
        resolve.return_value = [(None, None, None, None, ("93.184.216.34", 443))]
        self.assertEqual(validate_public_http_url("https://example.com/article"), "https://example.com/article")

    @patch("backend.security.url_validation.socket.getaddrinfo")
    def test_rejects_hostname_with_any_private_dns_answer(self, resolve):
        resolve.return_value = [
            (None, None, None, None, ("93.184.216.34", 443)),
            (None, None, None, None, ("192.168.1.5", 443)),
        ]
        with self.assertRaises(UnsafeRemoteURL):
            validate_public_http_url("https://example.com/")

    @patch("backend.security.url_validation.socket.getaddrinfo", side_effect=OSError("private detail"))
    def test_dns_failure_is_safe(self, _resolve):
        with self.assertRaises(UnsafeRemoteURL) as raised:
            validate_public_http_url("https://example.com/")
        self.assertNotIn("private detail", str(raised.exception))

    def test_fixed_window_rate_limit_enforces_threshold_and_isolates_keys(self):
        limiter = FixedWindowRateLimiter()
        self.assertEqual(limiter.allow("account-a", "/auth/signin", 2, 60, now=10), (True, 50))
        self.assertTrue(limiter.allow("account-a", "/auth/signin", 2, 60, now=11)[0])
        allowed, retry_after = limiter.allow("account-a", "/auth/signin", 2, 60, now=12)
        self.assertFalse(allowed)
        self.assertGreater(retry_after, 0)
        self.assertTrue(limiter.allow("account-b", "/auth/signin", 2, 60, now=12)[0])
        self.assertTrue(limiter.allow("account-a", "/auth/signup", 2, 60, now=12)[0])


if __name__ == "__main__":
    unittest.main()
