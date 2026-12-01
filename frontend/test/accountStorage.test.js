import test from "node:test";
import assert from "node:assert/strict";

import {
  getAccountId,
  getAccountStorageItem,
  clearAuthenticationStorage,
  expireAuthenticationStorage,
  setAccountStorageItem,
} from "../src/utils/accountStorage.js";

const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.has(key) ? storage.get(key) : null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};
globalThis.window = {
  dispatchEvent() {},
};

function tokenFor(userId) {
  const payload = btoa(JSON.stringify({ user_id: userId }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `header.${payload}.signature`;
}

function setAccount(userId) {
  localStorage.setItem("token", tokenFor(userId));
  localStorage.setItem("user", JSON.stringify({ id: userId }));
}

test("chat cache uses a separate namespace for each JWT user", () => {
  storage.clear();
  setAccount("user-a");
  assert.equal(setAccountStorageItem("axel_recent_chats", "A chats"), true);

  setAccount("user-b");
  assert.equal(getAccountId(), "user-b");
  assert.equal(getAccountStorageItem("axel_recent_chats"), null);
  assert.equal(setAccountStorageItem("axel_recent_chats", "B chats"), true);

  setAccount("user-a");
  assert.equal(getAccountStorageItem("axel_recent_chats"), "A chats");
  setAccount("user-b");
  assert.equal(getAccountStorageItem("axel_recent_chats"), "B chats");
});

test("a cached profile that disagrees with the JWT cannot select a cache namespace", () => {
  storage.clear();
  localStorage.setItem("token", tokenFor("user-a"));
  localStorage.setItem("user", JSON.stringify({ id: "user-b" }));
  assert.equal(getAccountId(), null);
  assert.equal(setAccountStorageItem("axel_messages", "private"), false);
  assert.equal(getAccountStorageItem("axel_messages"), null);
});

test("legacy unscoped chat keys are not read as an account's history", () => {
  storage.clear();
  setAccount("user-a");
  localStorage.setItem("axel_recent_chats", "legacy shared chat list");
  assert.equal(getAccountStorageItem("axel_recent_chats"), null);
});

test("logout clears active account pointers but keeps that account's recent history", () => {
  storage.clear();
  setAccount("user-a");
  setAccountStorageItem("session_id", "session-a");
  setAccountStorageItem("active_chat_id", "chat-a");
  setAccountStorageItem("axel_messages", "active messages");
  setAccountStorageItem("axel_recent_chats", "Account A history");

  clearAuthenticationStorage();

  assert.equal(localStorage.getItem("token"), null);
  setAccount("user-b");
  assert.equal(getAccountStorageItem("session_id"), null);
  assert.equal(getAccountStorageItem("active_chat_id"), null);
  assert.equal(getAccountStorageItem("axel_messages"), null);
  assert.equal(getAccountStorageItem("axel_recent_chats"), null);
  setAccount("user-a");
  assert.equal(getAccountStorageItem("axel_recent_chats"), "Account A history");
});

test("expired access token preserves the account's drafts and conversation cache", () => {
  storage.clear();
  setAccount("user-a");
  setAccountStorageItem("session_id", "session-a");
  setAccountStorageItem("axel_recent_chats", "Account A history");

  expireAuthenticationStorage();

  assert.equal(localStorage.getItem("token"), null);
  setAccount("user-a");
  assert.equal(getAccountStorageItem("session_id"), "session-a");
  assert.equal(getAccountStorageItem("axel_recent_chats"), "Account A history");
});
