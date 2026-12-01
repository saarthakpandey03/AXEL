import api from "./api";

export const fetchAuthenticatedImage = async (imageUrl, { signal } = {}) => {
    if (!imageUrl || /^(?:blob:|data:)/i.test(imageUrl)) {
        throw new Error("This image does not have a persistent authenticated URL.");
    }
    let parsedUrl;
    try {
        parsedUrl = new URL(imageUrl, api.defaults.baseURL);
    } catch {
        throw new Error("The saved image URL is invalid.");
    }
    if (!/^\/(?:generated-images|attachments)\//.test(parsedUrl.pathname)) {
        throw new Error("The saved image URL is not an authenticated AXEL image route.");
    }
    // Route old absolute localhost/production URLs through the current API host. The
    // JWT is therefore never sent to a host taken from persisted conversation data.
    const sessionId = parsedUrl.searchParams.get("session_id");
    const relativeUrl = `${parsedUrl.pathname}${sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : ""}`;
    const { data } = await api.get(relativeUrl, { responseType: "blob", signal });
    if (!data?.type?.startsWith("image/")) {
        throw new Error("The image service returned an invalid image response.");
    }
    return data;
};

export const checkImageEligibility = async (provider, signal) => {
    const response = await api.get("/image-generation/eligibility", {
        params: { provider },
        signal,
    });
    return response.data;
};

export const generateImage = async ({
    sessionId,
    provider = "nvidia",
    prompt,
    aspectRatio = "1:1",
    imageSize = "1K",
    file = null,
    signal,
    authToken,
    requestId,
    userMessageId,
    assistantMessageId,
}) => {

    const headers = {
        "X-Session-Id": sessionId,
        "X-Request-ID": requestId || crypto.randomUUID(),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    };

    if (file) {
        const form = new FormData();
        form.append("file", file, file.name);
        form.append("prompt", prompt);
        const response = await api.post("/edit-image", form, { headers, signal });
        return response.data;
    }
    const response = await api.post(
        "/generate-image",
        {
            prompt,
            provider,
            aspect_ratio: aspectRatio,
            image_size: imageSize,
            user_message_id: userMessageId,
            assistant_message_id: assistantMessageId,
        },
        {
            headers: {
                ...headers,
            },
            signal,
        }
    );

    return response.data;
};
