import { useEffect, useRef, useState } from "react";

import WorkspaceLayout from "../layouts/WorkspaceLayout";
import { useSettings } from "../context/SettingsContext";
import api from "../services/api";
import {
    getAccountId,
    getAccountStorageItem,
    getAccountStorageKey,
    isAccountChangeStorageEvent,
} from "../utils/accountStorage";

// =================================================
// Remove duplicate messages
// =================================================

const persistentImageRoute = (value) => {
    if (typeof value !== "string" || !value || /^(?:blob:|data:)/i.test(value)) return undefined;
    try {
        const parsed = new URL(value, window.location.origin);
        if (!/^\/(?:generated-images|attachments)\//.test(parsed.pathname)) return undefined;
        const sessionId = parsed.searchParams.get("session_id");
        return `${parsed.pathname}${sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : ""}`;
    } catch {
        return undefined;
    }
};

const normalizeCachedImageReferences = (messages) => (Array.isArray(messages) ? messages : []).map((message) => {
    if (!message) return message;
    const normalized = { ...message };
    if (message.imageUrl) {
        const imageUrl = persistentImageRoute(message.imageUrl);
        if (imageUrl) normalized.imageUrl = imageUrl;
        else delete normalized.imageUrl;
    }
    if (message.attachment?.isImage || message.attachment?.type?.startsWith("image/")) {
        const url = persistentImageRoute(message.attachment.url);
        normalized.attachment = { ...message.attachment };
        if (url) normalized.attachment.url = url;
        else delete normalized.attachment.url;
    }
    return normalized;
});

const mergeCachedAndPersistedMessages = (cachedMessages, persistedMessages) => {
    const persistedById = new Map((persistedMessages || []).filter((message) => message?.id).map((message) => [message.id, message]));
    const merged = normalizeCachedImageReferences(cachedMessages).map((cached) => {
        const persisted = cached?.id ? persistedById.get(cached.id) : null;
        if (!persisted) return cached;
        persistedById.delete(cached.id);
        const result = { ...persisted, ...cached };
        if (persisted.imageUrl) result.imageUrl = persistentImageRoute(persisted.imageUrl);
        if (persisted.attachment?.url && (persisted.attachment.isImage || persisted.attachment.type?.startsWith("image/"))) {
            result.attachment = { ...cached.attachment, ...persisted.attachment };
        }
        return result;
    });
    return removeDuplicateMessages([...merged, ...normalizeCachedImageReferences([...persistedById.values()])]);
};

const removeDuplicateMessages = (messages) => {
    if (!Array.isArray(messages)) {
        return [];
    }

    const seenIds = new Set();

    return messages.filter((message) => {

        if (!message) {
            return false;
        }

        // Repeated prompts are valid conversation history. Only collapse an
        // actual duplicate record when it carries the same stable message ID.
        if (message.id && seenIds.has(message.id)) {
            return false;
        }
        if (message.id) seenIds.add(message.id);

        return true;
    });
};


// =================================================
// Normalize Recent Chats
// =================================================

const normalizeRecentChats = (chats) => {

    if (!Array.isArray(chats)) {
        return [];
    }

    const usedIds = new Set();

    return chats.map((chat, index) => {

        let id = chat?.id;

        if (!id || usedIds.has(id)) {

            id =
                `chat_${Date.now()}_${index}_${Math.random()
                    .toString(36)
                    .slice(2, 8)}`;

        }

        usedIds.add(id);

        return {

            ...chat,

            id,

            title:
                chat?.title ||
                "New Chat",

            messages:
                normalizeCachedImageReferences(chat?.messages || []),

            pinned:
                Boolean(chat?.pinned),

        };

    });
};

const parseStoredList = (value) => {
    try {
        const parsed = JSON.parse(value || "[]");
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const getInitialActiveId = () => getAccountStorageItem("active_chat_id");

const getInitialMessages = () => {
    try {
        const activeId = getInitialActiveId();
        if (activeId) {
            const chats = JSON.parse(getAccountStorageItem("axel_recent_chats", "[]"));
            const activeChat = chats.find((chat) => chat?.id === activeId || chat?.sessionId === activeId);
            return removeDuplicateMessages(normalizeCachedImageReferences(activeChat?.messages || []));
        }
        return removeDuplicateMessages(normalizeCachedImageReferences(JSON.parse(getAccountStorageItem("axel_messages", "[]"))));
    } catch (error) {
        console.warn("Failed to load conversation messages", error?.response?.status || error?.name || "unknown");
        return [];
    }
};


// =================================================
// Workspace
// =================================================

const Workspace = () => {

    // =================================================
    // Settings
    // =================================================

    const {
        typingAnimation,
        saveHistory,
    } = useSettings();


    // =================================================
    // Current Chat Messages
    // =================================================

    const [activeChatId, setActiveChatId] = useState(getInitialActiveId);
    const activeChatIdRef = useRef(activeChatId);
    const [chatGeneration, setChatGeneration] = useState(0);
    const [messages, setMessages] = useState(getInitialMessages);
    const [loadingByChatId, setLoadingByChatId] = useState({});
    const isTyping = Boolean(activeChatId && loadingByChatId[activeChatId]);

    const changeActiveChatId = (chatId) => {
        activeChatIdRef.current = chatId;
        setActiveChatId(chatId);
    };

    const setChatLoading = (chatId, loading) => {
        if (!chatId) return;
        setLoadingByChatId((previous) => {
            if (Boolean(previous[chatId]) === Boolean(loading)) return previous;
            const next = { ...previous };
            if (loading) next[chatId] = true;
            else delete next[chatId];
            return next;
        });
    };


    // =================================================
    // Recent Chats
    // =================================================

    const [recentChats, setRecentChats] =
        useState(() => {

            try {

                const saved =
                        getAccountStorageItem("axel_recent_chats");

                if (!saved) {
                    return [];
                }

                const parsed =
                    JSON.parse(saved);

                const normalized =
                    normalizeRecentChats(
                        parsed
                    );

                // Legacy unscoped chat caches are deliberately not imported: their owner
                // cannot be proven from browser storage alone.

                return normalized;

            } catch (error) {

                console.warn("Failed to load recent chats", error?.name || "unknown");

                return [];

            }

        });

    useEffect(() => {
        const accountId = getAccountId();
        const token = localStorage.getItem("token");
        if (!accountId || !token) return undefined;
        let active = true;

        api.get("/api/chat/conversations", {
            headers: { Authorization: `Bearer ${token}` },
        }).then(({ data }) => {
            if (!active || getAccountId() !== accountId || localStorage.getItem("token") !== token) return;
            const owned = (data?.conversations || []).map((conversation) => ({
                id: conversation.session_id,
                sessionId: conversation.session_id,
                title: conversation.title || "New Chat",
                messages: conversation.messages || [],
                updatedAt: conversation.updated_at ? new Date(conversation.updated_at).getTime() : Date.now(),
                pinned: false,
            }));
            const deletedIds = parseStoredList(getAccountStorageItem("deleted_chat_ids", "[]"));
            const deletedSet = new Set(deletedIds);
            const visibleOwned = owned.filter((chat) => !deletedSet.has(chat.sessionId));
            const ownedIds = new Set(visibleOwned.map((chat) => chat.sessionId));
            const cacheKey = getAccountStorageKey("axel_recent_chats", accountId);
            const scopedCache = parseStoredList(cacheKey ? localStorage.getItem(cacheKey) : null);
            const activeOwned = visibleOwned.find((chat) => chat.sessionId === activeChatIdRef.current);
            if (activeOwned) {
                const activeCached = scopedCache.find((chat) => (chat.sessionId || chat.id) === activeOwned.sessionId);
                setMessages((current) => activeChatIdRef.current === activeOwned.sessionId
                    ? mergeCachedAndPersistedMessages(
                        activeCached?.messages?.length ? activeCached.messages : current,
                        activeOwned.messages,
                    )
                    : current);
            }
            setRecentChats((previous) => {
                const localChats = [...scopedCache, ...previous];
                const cacheBySession = new Map(localChats
                    .filter((chat) => ownedIds.has(chat.sessionId || chat.id))
                    .map((chat) => [chat.sessionId || chat.id, chat]));
                const refreshed = visibleOwned.map((chat) => {
                    const cached = cacheBySession.get(chat.sessionId);
                    return cached ? {
                        ...chat,
                        ...cached,
                        sessionId: chat.sessionId,
                        messages: mergeCachedAndPersistedMessages(cached.messages, chat.messages),
                    } : chat;
                }).filter((chat) => chat.messages.length > 0);
                const recovered = localChats.filter((chat) =>
                    !ownedIds.has(chat.sessionId || chat.id) && !deletedSet.has(chat.sessionId || chat.id)
                ).map((chat) => ({ ...chat, messages: normalizeCachedImageReferences(chat.messages) }));
                const unique = new Map();
                [...refreshed, ...recovered].forEach((chat) => unique.set(chat.sessionId || chat.id, chat));
                return [...unique.values()];
            });
        }).catch((error) => {
            // Keep the already account-partitioned local cache when the backend is unavailable.
            if (active && error?.response?.status !== 401) {
                console.warn("Unable to refresh this account's chat list from the backend.");
            }
        });

        return () => { active = false; };
    }, []);

    const saveMessagesForChat = (chatId, chatMessages) => {
        if (!chatId) return;
        setRecentChats((previous) => previous.map((chat) => (
            chat.sessionId === chatId || chat.id === chatId
                ? { ...chat, messages: chatMessages, updatedAt: Date.now() }
                : chat
        )));
    };


    // =================================================
    // Save Messages
    // =================================================

    useEffect(() => {

        if (!saveHistory) {
            return;
        }

        const cleanedMessages =
            removeDuplicateMessages(
                messages
            );

        const accountId = getAccountId();
        if (!accountId) return;
        localStorage.setItem(`axel:user:${encodeURIComponent(accountId)}:axel_messages`, JSON.stringify(cleanedMessages));

    }, [
        messages,
        saveHistory
    ]);


    // =================================================
    // Save Recent Chats
    // =================================================

    useEffect(() => {

        const accountId = getAccountId();
        if (!accountId) return;
        localStorage.setItem(`axel:user:${encodeURIComponent(accountId)}:axel_recent_chats`, JSON.stringify(recentChats));

    }, [
        recentChats
    ]);


    // =================================================
    // NEW CHAT
    // =================================================

    const handleNewChat = () => {

        setMessages([]);

        changeActiveChatId(null);
        setChatGeneration((generation) => generation + 1);

        const accountId = getAccountId();
        if (accountId) localStorage.removeItem(`axel:user:${encodeURIComponent(accountId)}:session_id`);

        if (accountId) localStorage.removeItem(`axel:user:${encodeURIComponent(accountId)}:axel_messages`);

        if (accountId) localStorage.removeItem(`axel:user:${encodeURIComponent(accountId)}:active_chat_id`);

    };

    const handleDeleteChat = (chat) => {
        const deletedId = chat.sessionId || chat.id;
        const accountId = getAccountId();
        if (accountId && deletedId) {
            const savedIds = parseStoredList(getAccountStorageItem("deleted_chat_ids", "[]"));
            const deletedIds = new Set(savedIds);
            deletedIds.add(deletedId);
            localStorage.setItem(`axel:user:${encodeURIComponent(accountId)}:deleted_chat_ids`, JSON.stringify([...deletedIds]));
        }
        setRecentChats((previous) => previous.filter((item) => item.id !== chat.id));
        if (activeChatId === chat.id || activeChatId === chat.sessionId) {
            handleNewChat();
        }
    };

    useEffect(() => {
        const leaveWorkspace = () => {
            setMessages([]);
            setRecentChats([]);
            changeActiveChatId(null);
            window.location.replace("/signin");
        };
        const onStorage = (event) => {
            if (isAccountChangeStorageEvent(event)) leaveWorkspace();
        };
        window.addEventListener("axel:account-changing", leaveWorkspace);
        window.addEventListener("storage", onStorage);
        return () => {
            window.removeEventListener("axel:account-changing", leaveWorkspace);
            window.removeEventListener("storage", onStorage);
        };
    }, []);


    // =================================================
    // RENDER
    // =================================================

    return (

        <WorkspaceLayout

            messages={messages}

            setMessages={setMessages}

            isTyping={isTyping}

            typingAnimation={typingAnimation}

            recentChats={recentChats}

            setRecentChats={setRecentChats}

            onNewChat={handleNewChat}

            activeChatId={activeChatId}

            setActiveChatId={changeActiveChatId}

            activeChatIdRef={activeChatIdRef}

            setChatLoading={setChatLoading}

            saveMessagesForChat={saveMessagesForChat}

            onDeleteChat={handleDeleteChat}

            chatGeneration={chatGeneration}

        />

    );

};

export default Workspace;
