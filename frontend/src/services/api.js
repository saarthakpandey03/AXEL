import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const apiBaseUrl = configuredApiUrl || (
    import.meta.env.DEV
        ? "http://127.0.0.1:8000"
        : "https://axel-a7ya.onrender.com"
);

const api = axios.create({
    baseURL: apiBaseUrl,

    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use(
    (config) => {
        const isAuthRequest = config.url?.startsWith("/auth/");

        if (!isAuthRequest) {
            const token = localStorage.getItem("token");

            if (token) {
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

export default api;
