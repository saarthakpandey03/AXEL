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
                Array.isArray(chat?.messages)
                    ? chat.messages
                    : [],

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
            return removeDuplicateMessages(activeChat?.messages || []);
        }
        return removeDuplicateMessages(JSON.parse(getAccountStorageItem("axel_messages", "[]")));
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
                        messages: cached.messages?.length ? cached.messages : chat.messages,
                    } : chat;
                }).filter((chat) => chat.messages.length > 0);
                const recovered = localChats.filter((chat) =>
                    !ownedIds.has(chat.sessionId || chat.id) && !deletedSet.has(chat.sessionId || chat.id)
                );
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
