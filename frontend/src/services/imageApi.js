import api from "./api";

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
