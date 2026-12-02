import test from "node:test";
import assert from "node:assert/strict";
import {
    consumeSessionReturnContext,
    getAccountStorageKey,
    saveSessionReturnContext,
} from "../src/utils/accountStorage.js";

class MemoryStorage {
    values = new Map();
    getItem(key) { return this.values.get(key) ?? null; }
    setItem(key, value) { this.values.set(key, String(value)); }
    removeItem(key) { this.values.delete(key); }
}

function accessToken(userId) {
    const payload = btoa(JSON.stringify({ user_id: userId }))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
    return `header.${payload}.signature`;
}

test("session return context restores the active workspace chat only for the same account", () => {
    const previousWindow = globalThis.window;
    const localStorage = new MemoryStorage();
    const sessionStorage = new MemoryStorage();
    globalThis.window = { location: { pathname: "/workspace" } };
    globalThis.localStorage = localStorage;
    globalThis.sessionStorage = sessionStorage;

    try {
        const priorToken = accessToken("account-a");
        const activeChatKey = getAccountStorageKey("active_chat_id", "account-a");
        localStorage.setItem(activeChatKey, "private-chat-id");
        saveSessionReturnContext(priorToken);

        assert.equal(sessionStorage.getItem("axel_session_return_context").includes("private-chat-id"), true);
        assert.deepEqual(consumeSessionReturnContext(accessToken("account-a")), {
            path: "/workspace",
            activeChatId: "private-chat-id",
        });
        assert.equal(consumeSessionReturnContext(accessToken("account-a")), null);
    } finally {
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
        delete globalThis.localStorage;
        delete globalThis.sessionStorage;
    }
});

test("session return context is discarded when a different account signs in", () => {
    const previousWindow = globalThis.window;
    globalThis.window = { location: { pathname: "/workspace" } };
    globalThis.localStorage = new MemoryStorage();
    globalThis.sessionStorage = new MemoryStorage();

    try {
        saveSessionReturnContext(accessToken("account-a"));
        assert.equal(consumeSessionReturnContext(accessToken("account-b")), null);
        assert.equal(globalThis.sessionStorage.getItem("axel_session_return_context"), null);
    } finally {
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
        delete globalThis.localStorage;
        delete globalThis.sessionStorage;
    }
});
