"""Backend-managed Gemini model rotation for voice-originated requests."""
import asyncio
import time
import re
from collections.abc import Awaitable, Callable

VOICE_GEMINI_MODELS = (
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
)
_rotation_lock = asyncio.Lock()
_rotation_position = 0
_TRANSIENT_CODES = {429, 500, 502, 503, 504}


async def next_voice_model() -> tuple[int, str]:
    global _rotation_position
    async with _rotation_lock:
        position = _rotation_position
        _rotation_position = (_rotation_position + 1) % len(VOICE_GEMINI_MODELS)
        return position, VOICE_GEMINI_MODELS[position]


async def generate_voice_gemini(call: Callable[[str], Awaitable[str]]) -> tuple[str, str]:
    position, selected = await next_voice_model()
    started = time.monotonic()
    print(f"[AXEL voice] selected_model={selected} rotation_position={position + 1}/{len(VOICE_GEMINI_MODELS)}")
    order = [(position + offset) % len(VOICE_GEMINI_MODELS) for offset in range(len(VOICE_GEMINI_MODELS))]
    for attempt, model_index in enumerate(order):
        model = VOICE_GEMINI_MODELS[model_index]
        try:
            answer = await call(model)
            elapsed = time.monotonic() - started
            print(f"[AXEL voice] response_model={model} duration_seconds={elapsed:.2f}")
            return answer, model
        except Exception as exc:
            code = getattr(exc, "status_code", None) or getattr(exc, "code", None)
            try:
                code = int(code)
            except (TypeError, ValueError):
                match = re.search(r"\b(429|500|502|503|504)\b", str(exc))
                code = int(match.group(1)) if match else None
            text = str(exc).lower()
            transient = code in _TRANSIENT_CODES or any(term in text for term in ("unavailable", "temporarily", "high demand"))
            print(f"[AXEL voice] model_failed={model} reason={'transient' if transient else 'non_transient'} code={code}")
            if not transient or attempt == len(order) - 1:
                print(f"[AXEL voice] all_models_exhausted duration_seconds={time.monotonic() - started:.2f}")
                raise RuntimeError("Voice response generation failed. Please retry or choose another provider.") from exc
            print(f"[AXEL voice] fallback_model={VOICE_GEMINI_MODELS[order[attempt + 1]]}")
            await asyncio.sleep(0.25)
