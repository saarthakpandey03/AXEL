"""Pull-driven chat streaming. A slow or disconnected reader also stops upstream reads."""
import json
import logging
import time
from contextlib import AsyncExitStack, aclosing, asynccontextmanager
from datetime import datetime, timezone

import anyio
from fastapi import HTTPException
from fastapi.responses import StreamingResponse
from openai import AsyncOpenAI
from pymongo import ReturnDocument

from backend.core.chat import chat
from backend.core.models import DEFAULT_GROQ_MODEL
from backend.core.provider_keys import create_gemini_client, safe_provider_error
from backend.core.provider_fallback import generate_with_gemini_fallback
from backend.core.voice_models import generate_voice_gemini
from backend.core.usage import FREE_RESPONSE_LIMIT, reserve_free_response, release_free_response
from backend.database.mongo import sessions_collection

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def provider_text(provider, model, key, prompt, rag):
    """Close the provider response even when cancellation interrupts an SDK read."""
    if not key:
        raise HTTPException(503, f"{provider.title()} is not configured.")
    async with AsyncExitStack() as stack:
        if provider == "gemini":
            client = create_gemini_client(key)
            stack.callback(client.close)
            api = await stack.enter_async_context(client.aio)
            response = await api.models.generate_content_stream(model=model, contents=prompt)
            await stack.enter_async_context(aclosing(response))

            async def chunks():
                finished = False
                async for part in response:
                    for candidate in part.candidates or []:
                        if candidate.finish_reason:
                            finished = candidate.finish_reason in {"STOP", "MAX_TOKENS"}
                    if part.text:
                        yield part.text
                if not finished:
                    raise RuntimeError("Incomplete Gemini response.")
        else:
            api = await stack.enter_async_context(AsyncOpenAI(
                api_key=key, base_url={"groq": "https://api.groq.com/openai/v1", "nvidia": "https://integrate.api.nvidia.com/v1"}.get(provider),
                timeout=90, max_retries=0,
            ))
            messages = [{"role": "user", "content": prompt}]
            if not rag:
                messages.insert(0, {"role": "system", "content": "You are AXEL, an intelligent and helpful AI assistant."})
            response = await api.chat.completions.create(model=model, messages=messages, stream=True)
            await stack.enter_async_context(response)

            async def chunks():
                finished = False
                async for part in response:
                    for choice in part.choices:
                        if choice.finish_reason:
                            finished = choice.finish_reason in {"stop", "length"}
                        if choice.delta.content:
                            yield choice.delta.content
                if not finished:
                    raise RuntimeError("Incomplete Groq response.")
        yield chunks()


async def stream_events(data, session_id, user_id, keys, model, request_id, started, *,
                        attachment=None, pre_reserved=False, rollback=None):
    selected = data.provider.strip().lower()
    actual = selected
    reserved = {selected} if pre_reserved else set()
    committed = False
    query = {"_id": session_id, "owner_id": user_id, "ownership_verified": True}
    pending = f"pending_streams.{request_id}"
    claimed = False

    def event(kind, **fields):
        return json.dumps(dict(type=kind, session_id=session_id, request_id=request_id, **fields)) + "\n"

    async def reserve(provider):
        if not keys[provider]["personal"] and provider not in reserved:
            with anyio.CancelScope(shield=True):
                await reserve_free_response(session_id, user_id, provider, request_id)
                reserved.add(provider)

    try:
        with anyio.CancelScope(shield=True):
            claim = await sessions_collection.update_one(
                {**query, pending: {"$exists": False}, "completed_stream_ids": {"$ne": request_id}},
                {"$set": {pending: datetime.now(timezone.utc)}},
            )
            if not claim.modified_count:
                raise HTTPException(409, "This message is already being processed or has finished.")
            claimed = True
        await reserve(selected)
        yield event("stream_started")
        resources = AsyncExitStack()
        try:
            async def generate(prompt, *, rag):
                async def open_model(provider, chosen):
                    nonlocal actual
                    await reserve(provider)
                    attempt = AsyncExitStack()
                    try:
                        connected = time.perf_counter()
                        iterator = await attempt.enter_async_context(provider_text(
                            provider, chosen, keys[provider]["api_key"], prompt, rag,
                        ))
                        logger.info("stream provider=%s setup_ms=%.1f", provider, (time.perf_counter()-connected)*1000)
                        first = await anext(iterator)
                    except BaseException:
                        with anyio.CancelScope(shield=True):
                            await attempt.aclose()
                        raise
                    resources.push_async_callback(attempt.aclose)
                    actual = provider
                    return first, iterator

                async def gemini(chosen=model):
                    return await open_model("gemini", chosen)

                async def groq(chosen):
                    return await open_model("groq", chosen)

                # Retry only while opening a stream. Once content has been exposed
                # a retry would splice two independent answers into one message.
                if data.voice_mode and selected == "gemini":
                    result, _ = await generate_voice_gemini(gemini)
                elif selected == "openai":
                    try:
                        result = await open_model("openai", model)
                    except Exception as exc:
                        raise safe_provider_error("openai", exc) from None
                elif selected == "nvidia":
                    try:
                        result = await open_model("nvidia", model)
                    except Exception as exc:
                        raise safe_provider_error("nvidia", exc) from None
                elif keys[selected]["personal"]:
                    try:
                        result = await open_model(selected, model)
                    except Exception as exc:
                        raise safe_provider_error(selected, exc) from None
                else:
                    result, _ = await generate_with_gemini_fallback(
                        primary_provider=selected, primary_model=model, gemini_call=gemini,
                        groq_call=groq, groq_model=DEFAULT_GROQ_MODEL,
                    )
                first, iterator = result
                yield first
                async for delta in iterator:
                    yield delta

            output = await chat(session_id, data.message, selected, model, attachment=attachment,
                                voice_mode=data.voice_mode, user_id=user_id, provider_keys=keys,
                                stream_generation=generate)
            pieces = []
            if isinstance(output, str):  # A local RAG status, without a model call.
                answer = output
            else:
                async with aclosing(output):
                    async for delta in output:
                        if not pieces:
                            logger.info("stream request=%s ttft_ms=%.1f", request_id, (time.perf_counter()-started)*1000)
                        pieces.append(delta)
                        yield event("content_delta", text=delta)
                answer = "".join(pieces)
            if not answer.strip():
                raise RuntimeError("Empty answer")
        finally:
            with anyio.CancelScope(shield=True):
                await resources.aclose()

        # One database operation commits the ordered turn and the quota increment.
        now = datetime.now(timezone.utc)
        turn = [{"role": role, "content": content, "createdAt": now, "request_id": request_id}
                for role, content in (("user", data.message), ("assistant", answer))]
        if attachment:
            turn[0]["attachment"] = attachment
        base = f"usage.{actual}"
        charged = actual in reserved and bool(pieces)
        update = {"$push": {"history": {"$each": turn, "$slice": -20},
                            "completed_stream_ids": {"$each": [request_id], "$slice": -256}}}
        update["$set"] = {"updated_at": now}
        commit_query = {**query, pending: {"$exists": True}, "completed_stream_ids": {"$ne": request_id}}
        update["$unset"] = {pending: ""}
        for p in reserved:
            reservation = f"usage.{p}.reservations.{request_id}"
            commit_query[reservation] = {"$exists": True}
            update.setdefault("$unset", {})[reservation] = ""
            update.setdefault("$inc", {})[f"usage.{p}.free_reserved"] = -1
        if charged:
            update["$inc"][base + ".free_used"] = 1
            update["$push"][base + ".completed_request_ids"] = request_id
        with anyio.CancelScope(shield=True):
            doc = await sessions_collection.find_one_and_update(commit_query, update, projection={"usage": 1},
                                                               return_document=ReturnDocument.AFTER)
            if doc is None:
                raise HTTPException(409, "This request has already finished.")
            reserved.clear()
            claimed = False
            committed = True
        used = doc.get("usage", {}).get(selected, {}).get("free_used", 0)
        personal = keys[selected]["personal"]
        usage = dict(provider=selected, using_personal_key=personal, free_used=used, free_limit=FREE_RESPONSE_LIMIT,
                     free_remaining=max(0, FREE_RESPONSE_LIMIT-used), free_limit_reached=not personal and used >= FREE_RESPONSE_LIMIT)
        logger.info("stream request=%s total_ms=%.1f characters=%d", request_id, (time.perf_counter()-started)*1000, len(answer))
        yield event("stream_completed", status="success", answer=answer, provider=actual, usage=usage, attachment=attachment)
    except HTTPException as error:
        yield event("stream_error", detail=error.detail)
    except Exception:
        yield event("stream_error", detail="The response was interrupted. Please try again or choose another model.")
    finally:
        with anyio.CancelScope(shield=True):
            for p in reserved:
                await release_free_response(session_id, user_id, p, request_id)
            if claimed:
                await sessions_collection.update_one(query, {"$unset": {pending: ""}})
            if rollback and not committed:
                await rollback()


class ChatStreamResponse(StreamingResponse):
    async def stream_response(self, send):
        try:
            await super().stream_response(send)
        finally:
            with anyio.CancelScope(shield=True):
                await self.body_iterator.aclose()
