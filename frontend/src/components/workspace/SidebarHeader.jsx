import {
    PanelLeft,
    Plus,
    Search,
    Sparkles,
} from "lucide-react";

const SidebarHeader = ({
    collapsed,
    setCollapsed,
    onSearch,
    onNewChat,
    mobile,
}) => {

    if (mobile) {
        return (
            <div className="axel-sidebar-header border-b border-[#E5E0D8] p-4 dark:border-[#36322E]">
                <button
                    type="button"
                    onClick={onNewChat}
                    className="axel-new-chat mb-2 flex min-h-11 w-full items-center gap-3 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]"
                >
                    <Plus size={18} />
                    <span>New Chat</span>
                </button>
                <button
                    type="button"
                    onClick={onSearch}
                    className="axel-sidebar-search flex min-h-11 w-full items-center gap-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] px-4 py-2.5 text-left text-sm font-medium text-[#1C1917] transition hover:bg-[#EAE6DF] dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF] dark:hover:bg-[#2B2825]"
                >
                    <Search size={18} />
                    <span>Search Chats</span>
                </button>
            </div>
        );
    }

    return (

        <div className="axel-sidebar-header
            border-b
            border-[#E5E0D8]
            p-4
            dark:border-[#36322E]
        ">

            {/* Logo + Hamburger */}

            <div
                className={`group relative mb-4 flex items-center ${
                    collapsed
                        ? "justify-center"
                        : "justify-between"
                }`}
            >

                {/* Logo */}

                <div
                    className={`
                        flex
                        items-center
                        gap-2.5
                        transition-all
                        duration-200

                        ${
                            collapsed
                                ? "group-hover:opacity-0"
                                : "opacity-100"
                        }
                    `}
                >

                    <div className="axel-sidebar-logo
                        flex
                        h-9
                        w-9
                        shrink-0
                        items-center
                        justify-center
                        rounded-xl
                        bg-[#0F766E]
                        text-white
                        shadow-sm
                        dark:bg-[#14B8A6]
                        dark:text-[#181716]
                    ">
                        <Sparkles size={18} />
                    </div>

                    {!collapsed && (
                        <div>
                            <h1 className="
                                text-base
                                font-bold
                                tracking-tight
                                text-[#1C1917]
                                dark:text-[#F5F3EF]
                            ">
                                AXEL
                            </h1>

                            <p className="
                                text-[11px]
                                font-medium
                                text-[#78716C]
                                dark:text-[#9E9790]
                            ">
                                AI Workspace
                            </p>
                        </div>
                    )}

                </div>


                {/* Hamburger */}

                <button
                    type="button"
                    onClick={() =>
                        setCollapsed(!collapsed)
                    }
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    className={`
                        rounded-lg
                        p-1.5
                        text-[#78716C]
                        transition-colors
                        hover:bg-[#EAE6DF]
                        hover:text-[#1C1917]

                        dark:text-[#9E9790]
                        dark:hover:bg-[#2B2825]
                        dark:hover:text-[#F5F3EF]

                        ${
                            collapsed
                                ? "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100"
                                : "block"
                        }
                    `}
                >
                    <PanelLeft size={18} />
                </button>

            </div>


            {/* New Chat */}

            <button
                type="button"
                onClick={onNewChat}
                className={`
                    axel-new-chat
                    mb-2
                    flex
                    w-full
                    items-center
                    rounded-xl
                    transition-colors
                    duration-150

                    bg-[#0F766E]
                    text-white
                    shadow-sm
                    hover:bg-[#0D645D]
                    dark:bg-[#14B8A6]
                    dark:text-[#181716]
                    dark:hover:bg-[#2DD4BF]

                    ${
                        collapsed
                            ? "justify-center p-2.5"
                            : "gap-2.5 px-3.5 py-2.5"
                    }
                `}
            >

                <Plus size={18} />

                {!collapsed && (
                    <span className="text-sm font-semibold">
                        New Chat
                    </span>
                )}

            </button>


            {/* Search */}

            <button
                type="button"
                onClick={onSearch}
                className={`
                    axel-sidebar-search
                    flex
                    w-full
                    items-center
                    rounded-xl
                    border
                    border-[#E5E0D8]
                    bg-[#FAF9F6]
                    transition-colors
                    duration-150

                    text-[#1C1917]
                    hover:bg-[#EAE6DF]

                    dark:border-[#36322E]
                    dark:bg-[#181716]
                    dark:text-[#F5F3EF]
                    dark:hover:bg-[#2B2825]

                    ${
                        collapsed
                            ? "justify-center p-2.5"
                            : "gap-2.5 px-3.5 py-2.5"
                    }
                `}
            >

                <Search size={18} className="text-[#78716C] dark:text-[#9E9790]" />

                {!collapsed && (
                    <span className="text-sm font-medium">
                        Search Chats
                    </span>
                )}

            </button>

        </div>
    );
};

export default SidebarHeader;
