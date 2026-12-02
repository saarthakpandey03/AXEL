import axios from "axios";
import { expireAuthenticationStorage, saveSessionReturnContext } from "../utils/accountStorage";
import { createSingleFlight } from "./refreshCoordinator";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
const apiBaseUrl = configuredApiUrl || (
    import.meta.env.DEV
        ? `http://${typeof window !== "undefined" && window.location.hostname === "localhost" ? "localhost" : "127.0.0.1"}:8000`
        : "https://axel-a7ya.onrender.com"
);

const api = axios.create({
    baseURL: apiBaseUrl,
    withCredentials: true,

    headers: {
        "Content-Type": "application/json",
    },
});

const isAuthEndpoint = (url = "") => /\/auth\/(signin|signup|refresh|logout)(?:$|[?#])/.test(url);

function tokenSubject(token) {
    try {
        const segment = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(segment.padEnd(Math.ceil(segment.length / 4) * 4, "=")));
        return payload.user_id || null;
    } catch {
        return null;
    }
}

async function requestRefreshedToken(expectedToken) {
    const currentToken = localStorage.getItem("token");
    if (currentToken && currentToken !== expectedToken) {
        const currentUserId = tokenSubject(currentToken);
        if (currentUserId && currentUserId === tokenSubject(expectedToken)) return currentToken;
        throw new Error("AXEL account changed while the request was running.");
    }
    const { data } = await axios.post(
        `${apiBaseUrl}/auth/refresh`,
        {},
        { withCredentials: true, headers: { "Content-Type": "application/json" } },
    );
    if (!data?.access_token) throw new Error("Refresh response did not include an access token.");
    const refreshedUserId = tokenSubject(data.access_token);
    const expectedUserId = tokenSubject(expectedToken);
    if (expectedUserId && refreshedUserId !== expectedUserId) {
        throw new Error("AXEL account changed while the request was running.");
    }
    const tokenAfterRefresh = localStorage.getItem("token");
    if (tokenAfterRefresh && tokenAfterRefresh !== expectedToken) {
        if (tokenSubject(tokenAfterRefresh) === expectedUserId) return tokenAfterRefresh;
        throw new Error("AXEL account changed while the request was running.");
    }
    localStorage.setItem("token", data.access_token);
    return data.access_token;
}

const refreshAccessToken = createSingleFlight((expectedToken) => {
    const refresh = () => requestRefreshedToken(expectedToken);
    return typeof navigator !== "undefined" && navigator.locks?.request
        ? navigator.locks.request("axel-auth-refresh", refresh)
        : refresh();
});

api.interceptors.request.use(
    (config) => {
        const isAuthRequest = config.url?.startsWith("/auth/");

        if (!isAuthRequest) {
            const token = localStorage.getItem("token");

            if (token && !config.headers.Authorization) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        }

        if (config.data instanceof FormData) {
            delete config.headers["Content-Type"];
        } else {
            config.headers["Content-Type"] = "application/json";
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._axelRetried ||
            isAuthEndpoint(originalRequest.url)
        ) {
            return Promise.reject(error);
        }

        originalRequest._axelRetried = true;
        const authorization = originalRequest.headers?.Authorization
            || originalRequest.headers?.get?.("Authorization")
            || "";
        const failedToken = /^Bearer\s+(.+)$/i.exec(authorization)?.[1]
            || localStorage.getItem("token");
        try {
            const accessToken = await refreshAccessToken(failedToken);
            if (failedToken && tokenSubject(accessToken) !== tokenSubject(failedToken)) {
                error.axelRefreshFailure = "account-changed";
                return Promise.reject(error);
            }
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return api.request(originalRequest);
        } catch (refreshError) {
            const refreshRejected = refreshError.response?.status === 401;
            error.axelRefreshFailure = refreshRejected ? "invalid" : "unavailable";
            if (refreshRejected && localStorage.getItem("token") === failedToken) {
                saveSessionReturnContext(failedToken);
                expireAuthenticationStorage();
                if (typeof window !== "undefined" && window.location.pathname !== "/signin") {
                    window.location.replace("/signin?reason=session-expired");
                }
            }
            return Promise.reject(error);
        }
    },
);

export default api;
