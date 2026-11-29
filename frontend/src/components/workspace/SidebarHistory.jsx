import { useEffect, useRef, useState } from "react";
import {
    MessageSquare,
    MoreHorizontal,
    Pin,
    PinOff,
    Pencil,
    Trash2,
} from "lucide-react";

const SidebarHistory = ({
    collapsed,
    recentChats,
    setRecentChats,
    onSelectChat,
    activeChatId,
    onDeleteChat,
}) => {

    const [openMenu, setOpenMenu] = useState(null);
    const [editingChat, setEditingChat] = useState(null);
    const [editTitle, setEditTitle] = useState("");
    const historyRef = useRef(null);

    useEffect(() => {
        if (!openMenu) return undefined;

        const closeOnOutsidePointer = (event) => {
            if (!historyRef.current?.contains(event.target)) {
                setOpenMenu(null);
            }
        };

        document.addEventListener("pointerdown", closeOnOutsidePointer);
        return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
    }, [openMenu]);


    // =========================
    // Pin / Unpin
    // =========================

    const handlePin = (chatId) => {

        setRecentChats((prev) => {

            const updated = prev.map((chat) =>
                chat.id === chatId
                    ? {
                        ...chat,
                        pinned: !chat.pinned,
                    }
                    : chat
            );

            return updated.sort((a, b) => {

                if (a.pinned === b.pinned) {
                    return 0;
                }

                return a.pinned ? -1 : 1;
            });

        });

        setOpenMenu(null);
    };


    // =========================
    // Rename
    // =========================

    const startRename = (chat) => {

        setEditingChat(chat.id);
        setEditTitle(chat.title);
        setOpenMenu(null);
    };


    const saveRename = (chatId) => {

        const title = editTitle.trim();

        if (!title) {
            setEditingChat(null);
            return;
        }

        setRecentChats((prev) =>
            prev.map((chat) =>
                chat.id === chatId
                    ? {
                        ...chat,
                        title,
                    }
                    : chat
            )
        );

        setEditingChat(null);
        setEditTitle("");
    };


    // =========================
    // Delete
    // =========================

    const handleDelete = (chat) => {
        if (onDeleteChat) {
            onDeleteChat(chat);
        } else {
            setRecentChats((prev) => prev.filter((item) => item.id !== chat.id));
        }

        setOpenMenu(null);
    };


    // =========================
    // Sort
    // =========================

    const sortedChats = [...recentChats].sort(
        (a, b) => {

            if (a.pinned === b.pinned) {
                return 0;
            }

            return a.pinned ? -1 : 1;
        }
    );


    const pinnedChats = sortedChats.filter(
        (chat) => chat.pinned
    );

    const normalChats = sortedChats.filter(
        (chat) => !chat.pinned
    );


    // =========================
    // Chat Item
    // =========================

    const renderChat = (chat) => {

        const isEditing =
            editingChat === chat.id;
        const isActive = activeChatId && (
            activeChatId === chat.id || activeChatId === chat.sessionId
        );

        return (

            <div
                key={chat.id}
                className="group relative"
            >

                <button
                    type="button"
                    onClick={() => {

                        if (!isEditing) {
                            onSelectChat?.(chat);
                        }

                    }}
                    title={
                        collapsed
                            ? chat.title
                            : undefined
                    }
                    aria-current={isActive ? "page" : undefined}
                    className={`axel-chat-history-item ${isActive ? "is-active" : ""}
                        flex
                        w-full
                        items-center
                        rounded-xl
                        text-left
                        transition-colors
                        duration-150
                        ${
                            isActive
                                ? "bg-[#E6F2F0] text-[#0F766E] font-medium dark:bg-[#182C29] dark:text-[#14B8A6]"
                                : "text-[#44403C] hover:bg-[#EAE6DF] hover:text-[#1C1917] dark:text-[#D4CECA] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]"
                        }
                        ${
                            collapsed
                                ? "justify-center p-2.5"
                                : "gap-2.5 px-3 py-2.5 pr-12"
                        }
                    `}
                >

                    <MessageSquare
                        size={16}
                        className={`axel-chat-history-icon shrink-0 ${
                            isActive
                                ? "text-[#0F766E] dark:text-[#14B8A6]"
                                : "text-[#78716C] dark:text-[#9E9790]"
                        }`}
                    />


                    {!collapsed && (

                        <>

                            {isEditing ? (

                                <input
                                    autoFocus
                                    value={editTitle}
                                    onChange={(e) =>
                                        setEditTitle(
                                            e.target.value
                                        )
                                    }
                                    onClick={(e) =>
                                        e.stopPropagation()
                                    }
                                    onKeyDown={(e) => {

                                        if (e.key === "Enter") {
                                            saveRename(chat.id);
                                        }

                                        if (e.key === "Escape") {
                                            setEditingChat(null);
                                        }

                                    }}
                                    className="
                                        min-w-0
                                        flex-1
                                        rounded-md
                                        border
                                        border-[#E5E0D8]
                                        bg-[#FAF9F6]
                                        px-2
                                        py-0.5
                                        text-xs
                                        text-[#1C1917]
                                        outline-none
                                        dark:border-[#36322E]
                                        dark:bg-[#181716]
                                        dark:text-[#F5F3EF]
                                    "
                                />

                            ) : (

                                <span className="min-w-0 flex-1 truncate text-xs sm:text-sm">
                                    {chat.title}
                                </span>

                            )}

                        </>

                    )}

                </button>


                {/* Three Dots */}

                {!collapsed && !isEditing && (

                    <button
                        type="button"
                        onClick={(e) => {

                            e.stopPropagation();

                            setOpenMenu(
                                openMenu === chat.id
                                    ? null
                                    : chat.id
                            );

                        }}
                        aria-label="Chat options"
                        className="
                            axel-chat-history-actions
                            absolute
                            right-0.5
                            top-1/2
                            -translate-y-1/2
                            flex
                            h-11
                            w-11
                            items-center
                            justify-center
                            touch-manipulation
                            rounded-lg
                            text-[#78716C]
                            opacity-0
                            transition-all
                            group-hover:opacity-100
                            hover:bg-[#EAE6DF]
                            hover:text-[#1C1917]
                            dark:text-[#9E9790]
                            dark:hover:bg-[#2B2825]
                            dark:hover:text-[#F5F3EF]
                        "
                    >
                        <MoreHorizontal size={18} />
                    </button>

                )}


                {/* Menu */}

                {openMenu === chat.id && (

                    <div
                        className="
                            absolute
                            right-2
                            top-10
                            z-50
                            w-38
                            rounded-xl
                            border
                            border-[#E5E0D8]
                            bg-white
                            p-1
                            shadow-lg
                            dark:border-[#36322E]
                            dark:bg-[#242220]
                        "
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    >

                        {/* Pin */}

                        <button
                            type="button"
                            onClick={() =>
                                handlePin(chat.id)
                            }
                            className="
                                flex
                                w-full
                                items-center
                                gap-2.5
                                rounded-lg
                                px-2.5
                                py-2
                                text-xs
                                font-medium
                                text-[#1C1917]
                                transition-colors
                                hover:bg-[#F3F1EC]
                                dark:text-[#F5F3EF]
                                dark:hover:bg-[#2B2825]
                            "
                        >

                            {chat.pinned
                                ? <PinOff size={14} className="text-[#78716C] dark:text-[#9E9790]" />
                                : <Pin size={14} className="text-[#78716C] dark:text-[#9E9790]" />
                            }

                            <span>
                                {chat.pinned
                                    ? "Unpin Chat"
                                    : "Pin Chat"
                                }
                            </span>

                        </button>


                        {/* Rename */}

                        <button
                            type="button"
                            onClick={() =>
                                startRename(chat)
                            }
                            className="
                                flex
                                w-full
                                items-center
                                gap-2.5
                                rounded-lg
                                px-2.5
                                py-2
                                text-xs
                                font-medium
                                text-[#1C1917]
                                transition-colors
                                hover:bg-[#F3F1EC]
                                dark:text-[#F5F3EF]
                                dark:hover:bg-[#2B2825]
                            "
                        >

                            <Pencil size={14} className="text-[#78716C] dark:text-[#9E9790]" />

                            <span>Rename</span>

                        </button>


                        {/* Delete */}

                        <button
                            type="button"
                            onClick={() => handleDelete(chat)}
                            className="
                                flex
                                w-full
                                items-center
                                gap-2.5
                                rounded-lg
                                px-2.5
                                py-2
                                text-xs
                                font-medium
                                text-red-600
                                transition-colors
                                hover:bg-red-500/10
                                dark:text-red-400
                            "
                        >

                            <Trash2 size={14} />

                            <span>Delete</span>

                        </button>

                    </div>

                )}

            </div>

        );
    };


    return (

        <div
            ref={historyRef}
            className="
                flex-1
                overflow-y-auto
                p-2.5
            "
            onClick={() => setOpenMenu(null)}
        >

            {!collapsed && (

                <>

                    {/* Pinned */}

                    {pinnedChats.length > 0 && (

                        <div className="mb-4">

                            <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#9E9790]">
                                Pinned
                            </p>

                            <div className="space-y-0.5">
                                {pinnedChats.map(renderChat)}
                            </div>

                        </div>

                    )}


                    {/* Recent */}

                    <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#9E9790]">
                        Recent
                    </p>

                </>

            )}


            <div className="space-y-0.5">

                {normalChats.length === 0 &&
                pinnedChats.length === 0 ? (

                    !collapsed && (

                        <p className="px-2 py-3 text-xs text-[#78716C] dark:text-[#9E9790]">
                            No conversations yet
                        </p>

                    )

                ) : (

                    normalChats.map(renderChat)

                )}

            </div>

        </div>
    );
};

export default SidebarHistory;
