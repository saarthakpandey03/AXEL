import { useCallback, useEffect, useState } from "react";
import { fetchAuthenticatedImage } from "../services/imageApi";

export default function useAuthenticatedImage(imageUrl) {
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [result, setResult] = useState({ url: "", attempt: -1, src: "", blob: null, error: null });

    useEffect(() => {
        if (!imageUrl) return undefined;

        const controller = new AbortController();
        let objectUrl;
        let active = true;
        fetchAuthenticatedImage(imageUrl, { signal: controller.signal }).then((blob) => {
            if (!active) return;
            objectUrl = URL.createObjectURL(blob);
            setResult({ url: imageUrl, attempt: loadAttempt, src: objectUrl, blob, error: null });
        }).catch((error) => {
            if (!active || controller.signal.aborted) return;
            setResult({ url: imageUrl, attempt: loadAttempt, src: "", blob: null, error });
        });

        return () => {
            active = false;
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [imageUrl, loadAttempt]);

    const retry = useCallback(() => setLoadAttempt((attempt) => attempt + 1), []);
    const matchesCurrentUrl = result.url === imageUrl && result.attempt === loadAttempt;
    return {
        src: matchesCurrentUrl ? result.src : "",
        blob: matchesCurrentUrl ? result.blob : null,
        error: matchesCurrentUrl ? result.error : null,
        loading: Boolean(imageUrl && !matchesCurrentUrl),
        retry,
    };
}
