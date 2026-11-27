import asyncio
import re
from collections.abc import Awaitable, Callable, Sequence


GEMINI_RETRYABLE_STATUS_CODES = {502, 503, 504}
GEMINI_NO_FALLBACK_STATUS_CODES = {400, 401, 403, 404, 422}
GEMINI_MAX_ATTEMPTS = 3
GEMINI_RETRY_DELAYS_SECONDS = (0.5, 1.0)


class ProviderGenerationError(RuntimeError):
    """A provider failure with secrets removed from the displayed message."""


def _status_code(error: Exception) -> int | None:
    for candidate in (
        getattr(error, "status_code", None),
        getattr(error, "code", None),
        getattr(getattr(error, "response", None), "status_code", None),
    ):
        try:
            if candidate is not None:
                return int(candidate)
        except (TypeError, ValueError):
            pass

    match = re.search(r"(?<!\d)(402|400|401|403|404|422|429|502|503|504)(?!\d)", str(error))
    return int(match.group(1)) if match else None


def _safe_reason(error: Exception, status_code: int | None, secrets: Sequence[str]) -> str:
    message = " ".join(str(error).split())
    for secret in secrets:
        if secret:
            message = message.replace(secret, "[REDACTED]")

    if status_code is not None:
        return f"HTTP {status_code}: {message[:240]}"
    return f"{type(error).__name__}: {message[:240]}"


async def generate_with_gemini_fallback(
    *,
    primary_provider: str,
    primary_model: str,
    gemini_call: Callable[[], Awaitable[str]],
    groq_call: Callable[[str], Awaitable[str]],
    groq_model: str,
    secrets: Sequence[str] = (),
) -> tuple[str, str]:
    """Generate with the selected provider, retrying Gemini 5xx and falling back once."""
    provider = primary_provider.lower().strip()

    if provider == "groq":
        print(f"[AXEL] Primary provider=groq model={primary_model}")
        try:
            answer = await groq_call(primary_model)
        except Exception as error:
            reason = _safe_reason(error, _status_code(error), secrets)
            print(f"[AXEL] Final provider=groq status=failed reason={reason}")
            raise ProviderGenerationError(f"Groq request failed: {reason}") from None
        print("[AXEL] Final provider=groq status=success")
        return answer, "groq"

    print(f"[AXEL] Primary provider=gemini model={primary_model}")
    failure_reason = "Gemini request failed."
    should_fallback = False

    for attempt in range(1, GEMINI_MAX_ATTEMPTS + 1):
        try:
            answer = await gemini_call()
            print("[AXEL] Final provider=gemini status=success")
            return answer, "gemini"
        except Exception as error:
            status_code = _status_code(error)
            failure_reason = _safe_reason(error, status_code, secrets)
            print(
                f"[AXEL] Primary provider=gemini failed | attempt={attempt}/"
                f"{GEMINI_MAX_ATTEMPTS} reason={failure_reason}"
            )

            if status_code in GEMINI_NO_FALLBACK_STATUS_CODES:
                print(
                    "[AXEL] Fallback skipped for non-transient Gemini request error."
                )
                print("[AXEL] Final provider=none status=failed")
                raise ProviderGenerationError(
                    f"Gemini request failed: {failure_reason}"
                ) from None

            if status_code in {402, 429}:
                category = "billing" if status_code == 402 else "quota/rate limit"
                print(
                    f"[AXEL] Gemini {category} response; skipping retries and "
                    "trying the configured Groq fallback."
                )
                should_fallback = True
                break

            if status_code in GEMINI_RETRYABLE_STATUS_CODES:
                if attempt < GEMINI_MAX_ATTEMPTS:
                    delay = GEMINI_RETRY_DELAYS_SECONDS[attempt - 1]
                    print(
                        f"[AXEL] Retrying Gemini after {delay:.1f}s "
                        f"(attempt {attempt + 1}/{GEMINI_MAX_ATTEMPTS})."
                    )
                    await asyncio.sleep(delay)
                    continue
                should_fallback = True
                break

            if status_code is not None and 500 <= status_code < 600:
                should_fallback = True
                break

            # A transport timeout/connection failure has no HTTP code, so do
            # not retry it here; use the alternate provider once.
            if status_code is None and isinstance(
                error, (TimeoutError, ConnectionError)
            ):
                should_fallback = True
                break

            print("[AXEL] Fallback skipped for non-transient Gemini error.")
            print("[AXEL] Final provider=none status=failed")
            raise ProviderGenerationError(
                f"Gemini request failed: {failure_reason}"
            ) from None

    if not should_fallback:
        raise ProviderGenerationError(
            f"Gemini request failed: {failure_reason}"
        )

    print(
        f"[AXEL] Switching provider | primary=gemini fallback=groq "
        f"model={groq_model} reason={failure_reason}"
    )
    try:
        answer = await groq_call(groq_model)
    except Exception as error:
        reason = _safe_reason(error, _status_code(error), secrets)
        print(f"[AXEL] Final provider=groq status=failed reason={reason}")
        raise ProviderGenerationError(
            f"Gemini failed ({failure_reason}); Groq fallback failed ({reason})."
        ) from None

    print("[AXEL] Final provider=groq status=success")
    return answer, "groq"
