const ACCOUNT_CHANGE_KEY = "axel_account_change";
const SESSION_RETURN_CONTEXT_KEY = "axel_session_return_context";

function decodeTokenUserId(token) {
    try {
        const payload = token?.split(".")[1];
        if (!payload) return null;
        const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
        const decoded = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")));
        return typeof decoded.user_id === "string" && decoded.user_id ? decoded.user_id : null;
    } catch {
        return null;
    }
}

export function saveSessionReturnContext(token) {
    if (typeof window === "undefined") return;
    const userId = decodeTokenUserId(token);
    if (!userId) return;

    try {
        const activeChatKey = getAccountStorageKey("active_chat_id", userId);
        const context = {
            userId,
            // The protected app currently has a single workspace route; chat identity
            // stays in session storage instead of appearing in the redirect URL.
            path: "/workspace",
            activeChatId: activeChatKey ? localStorage.getItem(activeChatKey) : null,
        };
        sessionStorage.setItem(SESSION_RETURN_CONTEXT_KEY, JSON.stringify(context));
    } catch {
        // Session restoration is best-effort; authentication can still continue safely.
    }
}

export function consumeSessionReturnContext(newAccessToken) {
    if (typeof window === "undefined") return null;
    let context;
    try {
        context = JSON.parse(sessionStorage.getItem(SESSION_RETURN_CONTEXT_KEY) || "null");
        sessionStorage.removeItem(SESSION_RETURN_CONTEXT_KEY);
    } catch {
        return null;
    }

    const newUserId = decodeTokenUserId(newAccessToken);
    if (!context?.userId || context.userId !== newUserId) return null;
    return {
        path: "/workspace",
        activeChatId: typeof context.activeChatId === "string" ? context.activeChatId : null,
    };
}

/**
 * Client-side cache partition only. Authorization always comes from the backend's
 * validated JWT. If the cached user and token disagree, fail closed.
 */
export function getAccountId() {
    if (typeof window === "undefined") return null;
    const token = localStorage.getItem("token");
    const tokenUserId = decodeTokenUserId(token);
    if (!tokenUserId) return null;

    try {
        const user = JSON.parse(localStorage.getItem("user") || "null");
        const cachedUserId = user?.id || user?._id || user?.user_id;
        if (cachedUserId && String(cachedUserId) !== tokenUserId) return null;
    } catch {
        return null;
    }
    return tokenUserId;
}

export function getAccountStorageKey(name, accountId = getAccountId()) {
    if (!accountId) return null;
    return `axel:user:${encodeURIComponent(accountId)}:${name}`;
}

export function getAccountStorageItem(name, fallback = null, accountId = getAccountId()) {
    const key = getAccountStorageKey(name, accountId);
    if (!key) return fallback;
    return localStorage.getItem(key) ?? fallback;
}

export function setAccountStorageItem(name, value, accountId = getAccountId()) {
    const key = getAccountStorageKey(name, accountId);
    if (!key || getAccountId() !== accountId) return false;
    localStorage.setItem(key, value);
    return true;
}

export function removeAccountStorageItem(name, accountId = getAccountId()) {
    const key = getAccountStorageKey(name, accountId);
    if (!key) return false;
    localStorage.removeItem(key);
    return true;
}

export function notifyAccountChanging() {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new Event("axel:account-changing"));
    // storage events notify other tabs, where a local Event cannot reach.
    try {
        localStorage.setItem(ACCOUNT_CHANGE_KEY, `${Date.now()}:${crypto.randomUUID()}`);
    } catch {
        // The in-tab event still provides the required cleanup if storage is unavailable.
    }
}

export function isAccountChangeStorageEvent(event) {
    return event?.key === ACCOUNT_CHANGE_KEY;
}

export function clearAuthenticationStorage() {
    const accountId = getAccountId();
    notifyAccountChanging();
    removeAccountStorageItem("session_id", accountId);
    removeAccountStorageItem("active_chat_id", accountId);
    removeAccountStorageItem("axel_messages", accountId);
    ["token", "access_token", "refresh_token", "user", "current_user"].forEach((key) => {
        localStorage.removeItem(key);
    });
    try {
        sessionStorage.removeItem(SESSION_RETURN_CONTEXT_KEY);
    } catch {
        // Authentication cleanup must still complete if session storage is unavailable.
    }
}

// Expiry keeps account-partitioned drafts and conversations intact so they are
// available again after the user signs back into the same account.
export function expireAuthenticationStorage() {
    ["token", "access_token", "refresh_token", "user", "current_user"].forEach((key) => {
        localStorage.removeItem(key);
    });
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("axel:session-expired"));
    }
}

