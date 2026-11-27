import { useEffect, useMemo, useRef, useState } from "react";
import {
    Search,
    X,
    MessageSquare,
    Clock3,
} from "lucide-react";

const SearchModal = ({
    open,
    onClose,
    recentChats = [],
    onSelectChat,
}) => {

    const [query, setQuery] = useState("");
    const inputRef = useRef(null);

    useEffect(() => {

        if (open) {
            setQuery("");

            setTimeout(() => {
                inputRef.current?.focus();
            }, 50);
        }

    }, [open]);


    useEffect(() => {

        const handleKeyDown = (e) => {

            if (e.key === "Escape") {
                onClose();
            }

        };

        if (open) {
            document.addEventListener(
                "keydown",
                handleKeyDown
            );
        }

        return () => {
            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    }, [open, onClose]);


    const results = useMemo(() => {

        const search = query.trim().toLowerCase();

        if (!search) {
            return recentChats;
        }

        return recentChats.filter((chat) => {

            const title = String(
                chat.title ||
                chat.name ||
                chat.chatName ||
                ""
            ).toLowerCase();

            const content = Array.isArray(chat.messages)
                ? chat.messages
                    .map((message) =>
                        String(
                            message.content ||
                            message.text ||
                            ""
                        )
                    )
                    .join(" ")
                    .toLowerCase()
                : String(
                    chat.content ||
                    chat.lastMessage ||
                    ""
                ).toLowerCase();

            return (
                title.includes(search) ||
                content.includes(search)
            );

        });

    }, [query, recentChats]);


    const handleSelect = (chat) => {

        onSelectChat?.(chat);

        onClose();

    };


    if (!open) {
        return null;
    }


    return (

        <div
            className="
                fixed
                inset-0
                z-[9999]
                flex
                items-start
                justify-center
                bg-[#1C1917]/35
                px-4
                pt-[12vh]
                backdrop-blur-xs
                dark:bg-[#121110]/75
            "
            onMouseDown={(e) => {

                if (e.target === e.currentTarget) {
                    onClose();
                }

            }}
        >

            <div
                className="
                    flex
                    w-full
                    max-w-xl
                    flex-col
                    overflow-hidden
                    rounded-2xl
                    border
                    border-[#E5E0D8]
                    bg-white
                    shadow-xl
                    transition-colors
                    duration-200
                    dark:border-[#36322E]
                    dark:bg-[#242220]
                "
            >

                {/* ================= HEADER ================= */}

                <div
                    className="
                        flex
                        items-center
                        gap-3
                        border-b
                        border-[#E5E0D8]
                        px-4.5
                        py-3.5
                        dark:border-[#36322E]
                    "
                >

                    <Search
                        size={19}
                        className="
                            shrink-0
                            text-[#78716C]
                            dark:text-[#9E9790]
                        "
                    />

                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) =>
                            setQuery(e.target.value)
                        }
                        placeholder="Search chats and messages..."
                        className="
                            min-w-0
                            flex-1
                            bg-transparent
                            text-sm
                            text-[#1C1917]
                            outline-none
                            placeholder:text-[#A8A29E]
                            dark:text-[#F5F3EF]
                            dark:placeholder:text-[#78716C]
                        "
                    />

                    <button
                        type="button"
                        onClick={onClose}
                        className="
                            rounded-lg
                            p-1.5
                            text-[#78716C]
                            transition-colors
                            hover:bg-[#F3F1EC]
                            hover:text-[#1C1917]
                            dark:text-[#9E9790]
                            dark:hover:bg-[#2B2825]
                            dark:hover:text-[#F5F3EF]
                        "
                    >
                        <X size={17} />
                    </button>

                </div>


                {/* ================= RESULTS ================= */}

                <div className="max-h-[55vh] overflow-y-auto p-2">

                    {results.length === 0 ? (

                        <div
                            className="
                                flex
                                flex-col
                                items-center
                                justify-center
                                px-6
                                py-12
                                text-center
                            "
                        >

                            <Search
                                size={26}
                                className="
                                    mb-3
                                    text-[#D6D1C7]
                                    dark:text-[#45403B]
                                "
                            />

                            <p
                                className="
                                    text-xs
                                    font-semibold
                                    text-[#1C1917]
                                    dark:text-[#F5F3EF]
                                "
                            >
                                No conversations found
                            </p>

                            <p
                                className="
                                    mt-1
                                    text-[11px]
                                    text-[#78716C]
                                    dark:text-[#9E9790]
                                "
                            >
                                Try searching for another topic or title.
                            </p>

                        </div>

                    ) : (

                        <div className="space-y-1">

                            {results.map((chat, index) => {

                                const title =
                                    chat.title ||
                                    chat.name ||
                                    chat.chatName ||
                                    "Untitled conversation";

                                const lastMessage =
                                    Array.isArray(chat.messages)
                                        ? chat.messages
                                            .at(-1)?.content
                                        : chat.lastMessage ||
                                          chat.content ||
                                          "";

                                return (

                                    <button
                                        key={
                                            chat.id ||
                                            chat._id ||
                                            `search-${index}`
                                        }
                                        type="button"
                                        onClick={() =>
                                            handleSelect(chat)
                                        }
                                        className="
                                            flex
                                            w-full
                                            items-start
                                            gap-3
                                            rounded-xl
                                            px-3.5
                                            py-3
                                            text-left
                                            transition-colors
                                            hover:bg-[#F3F1EC]
                                            dark:hover:bg-[#2B2825]
                                        "
                                    >

                                        {/* Icon */}

                                        <div
                                            className="
                                                mt-0.5
                                                flex
                                                h-8
                                                w-8
                                                shrink-0
                                                items-center
                                                justify-center
                                                rounded-lg
                                                bg-[#EAE6DF]
                                                text-[#0F766E]
                                                dark:bg-[#1E1C1A]
                                                dark:text-[#14B8A6]
                                            "
                                        >
                                            <MessageSquare
                                                size={15}
                                            />
                                        </div>


                                        {/* Content */}

                                        <div className="min-w-0 flex-1">

                                            <p
                                                className="
                                                    truncate
                                                    text-xs
                                                    font-semibold
                                                    text-[#1C1917]
                                                    dark:text-[#F5F3EF]
                                                "
                                            >
                                                {title}
                                            </p>

                                            {lastMessage && (

                                                <p
                                                    className="
                                                        mt-0.5
                                                        line-clamp-2
                                                        text-[11px]
                                                        leading-relaxed
                                                        text-[#78716C]
                                                        dark:text-[#9E9790]
                                                    "
                                                >
                                                    {lastMessage}
                                                </p>

                                            )}

                                        </div>


                                        {/* Date */}

                                        <div
                                            className="
                                                flex
                                                shrink-0
                                                items-center
                                                gap-1
                                                text-[10px]
                                                text-[#A8A29E]
                                                dark:text-[#807A74]
                                            "
                                        >
                                            <Clock3 size={12} />

                                            <span>
                                                {chat.date ||
                                                 chat.updatedAt ||
                                                 ""}
                                            </span>

                                        </div>

                                    </button>

                                );

                            })}

                        </div>

                    )}

                </div>

            </div>

        </div>
    );
};

export default SearchModal;
