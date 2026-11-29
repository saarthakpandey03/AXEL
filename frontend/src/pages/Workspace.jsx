import { useEffect, useRef, useState } from "react";

import WorkspaceLayout from "../layouts/WorkspaceLayout";
import { useSettings } from "../context/SettingsContext";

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

const getInitialActiveId = () => localStorage.getItem("active_chat_id");

const getInitialMessages = () => {
    try {
        const activeId = getInitialActiveId();
        if (activeId) {
            const chats = JSON.parse(localStorage.getItem("axel_recent_chats") || "[]");
            const activeChat = chats.find((chat) => chat?.id === activeId || chat?.sessionId === activeId);
            return removeDuplicateMessages(activeChat?.messages || []);
        }
        return removeDuplicateMessages(JSON.parse(localStorage.getItem("axel_messages") || "[]"));
    } catch (error) {
        console.error("Failed to load messages:", error);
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
                    localStorage.getItem(
                        "axel_recent_chats"
                    );

                if (!saved) {
                    return [];
                }

                const parsed =
                    JSON.parse(saved);

                const normalized =
                    normalizeRecentChats(
                        parsed
                    );

                localStorage.setItem(
                    "axel_recent_chats",
                    JSON.stringify(normalized)
                );

                return normalized;

            } catch (error) {

                console.error(
                    "Failed to load recent chats:",
                    error
                );

                return [];

            }

        });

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

        localStorage.setItem(
            "axel_messages",
            JSON.stringify(
                cleanedMessages
            )
        );

    }, [
        messages,
        saveHistory
    ]);


    // =================================================
    // Save Recent Chats
    // =================================================

    useEffect(() => {

        localStorage.setItem(
            "axel_recent_chats",
            JSON.stringify(
                recentChats
            )
        );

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

        localStorage.removeItem(
            "session_id"
        );

        localStorage.removeItem(
            "axel_messages"
        );

        localStorage.removeItem("active_chat_id");
        try {
            const user = JSON.parse(localStorage.getItem("user") || "null");
            const userId = user?.id || user?._id || user?.email;
            if (userId) localStorage.removeItem(`axel_session_${userId}`);
        } catch {
            // Session cleanup is best-effort if local user data is malformed.
        }

    };

    const handleDeleteChat = (chat) => {
        setRecentChats((previous) => previous.filter((item) => item.id !== chat.id));
        if (activeChatId === chat.id || activeChatId === chat.sessionId) {
            handleNewChat();
        }
    };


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
