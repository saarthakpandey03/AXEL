import api from "./api";
import { getAccountStorageItem, setAccountStorageItem } from "../utils/accountStorage";


export const getSessionId = () => {
    try {
        const currentSessionId = getAccountStorageItem("session_id");
        if (currentSessionId) return currentSessionId;

        const sessionId = crypto.randomUUID();
        if (!setAccountStorageItem("session_id", sessionId)) return null;


        return sessionId;

    } catch (error) {

        console.warn("Failed to get session ID", error?.name || "unknown");

        return null;
    }
};


export const sendMessage = async (
    message,
    provider = "gemini",
    model = null,
    voiceMode = false,
    requestId = crypto.randomUUID(),
    stream = null,
) => {

    const sessionId =
        stream?.sessionId || getSessionId();


    const response = await api.post(
        "/message",
        {
            message,
            provider,
            model,
            voice_mode: voiceMode,
        },
        {
            ...(stream && { adapter: "fetch", responseType: "stream", signal: stream.signal }),
            headers: sessionId
                ? {
                    "X-Session-ID": sessionId,
                    "X-Request-ID": requestId,
                    ...(stream?.authToken && { Authorization: `Bearer ${stream.authToken}` }),
                    ...(stream && { Accept: "application/x-ndjson" }),
                }
                : {},
        }
    ).catch(async (error) => {
        if (error.response?.data instanceof ReadableStream) {
            error.response.data = await new Response(error.response.data).json().catch(() => ({}));
        }
        throw error;
    });


    if (!stream) return response.data;
    return readChatStream(response, sessionId, requestId, stream.onEvent);
};

export async function readChatStream(response, sessionId, requestId, onEvent) {
    if (!response.headers["content-type"]?.includes("application/x-ndjson")) {
        return new Response(response.data).json();
    }
    const reader = response.data.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) throw new Error("The stream ended before AXEL finished responding.");
            buffer += value;
            let newline;
            while ((newline = buffer.indexOf("\n")) >= 0) {
                const event = JSON.parse(buffer.slice(0, newline));
                buffer = buffer.slice(newline + 1);
                if (event.session_id !== sessionId || event.request_id !== requestId) throw new Error("Unexpected response identifier.");
                if (event.type === "stream_error") {
                    const failure = new Error(event.detail?.message || event.detail);
                    failure.response = { data: { detail: event.detail } };
                    throw failure;
                }
                if (event.type === "stream_completed") return event;
                onEvent(event);
            }
        }
    } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
    }
}
