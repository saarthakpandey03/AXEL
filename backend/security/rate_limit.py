"""Small bounded fixed-window rate limiter for a single FastAPI process."""

from collections import OrderedDict
import hashlib
import threading
import time


class FixedWindowRateLimiter:
    def __init__(self, max_keys: int = 20_000):
        self._buckets = OrderedDict()
        self._lock = threading.Lock()
        self._max_keys = max_keys
        self._calls_since_cleanup = 0

    def allow(self, identity: str, route: str, limit: int, window_seconds: int, now: float | None = None) -> tuple[bool, int]:
        current = time.monotonic() if now is None else now
        window = int(current // window_seconds)
        digest = hashlib.sha256(f"{route}:{identity}".encode("utf-8")).hexdigest()
        key = (digest, window)
        with self._lock:
            # Periodic stale-key cleanup avoids a full dictionary scan per request.
            self._calls_since_cleanup += 1
            if self._calls_since_cleanup >= 256 or len(self._buckets) >= self._max_keys:
                stale = [old_key for old_key in self._buckets if old_key[1] < window - 1]
                for old_key in stale:
                    self._buckets.pop(old_key, None)
                self._calls_since_cleanup = 0
            count = self._buckets.get(key, 0)
            if count >= limit:
                self._buckets.move_to_end(key)
                return False, max(1, int((window + 1) * window_seconds - current))
            self._buckets[key] = count + 1
            self._buckets.move_to_end(key)
            while len(self._buckets) > self._max_keys:
                self._buckets.popitem(last=False)
            return True, max(1, int((window + 1) * window_seconds - current))


rate_limiter = FixedWindowRateLimiter()
