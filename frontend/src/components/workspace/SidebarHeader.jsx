import {
    PanelLeft,
    Plus,
    Search,
} from "lucide-react";
import BrandLogo from "../BrandLogo";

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

            {/* Brand and sidebar toggle */}

            <div
                className={`mb-4 flex items-center ${
                    collapsed
                        ? "justify-center"
                        : "justify-between"
                }`}
            >
                {!collapsed && (
                    <div className="flex items-center gap-2.5">
                        <BrandLogo variant="full" className="h-12 w-12 shrink-0" />
                        <div>
                            <p className="text-[11px] font-medium text-[#78716C] dark:text-[#9E9790]">
                                AI Workspace
                            </p>
                        </div>
                    </div>
                )}

                <button
                    type="button"
                    onClick={() => setCollapsed((current) => !current)}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    aria-expanded={!collapsed}
                    className={`
                        group/toggle flex h-9 w-9 items-center justify-center rounded-xl transition-colors
                        ${collapsed
                            ? "text-[#78716C] hover:bg-[#EAE6DF] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]"
                            : "text-[#78716C] hover:bg-[#EAE6DF] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]"
                        }
                    `}
                >
                    {collapsed ? (
                        <>
                            <BrandLogo variant="symbol" className="h-6 w-8 group-hover/toggle:hidden" />
                            <PanelLeft size={18} className="hidden group-hover/toggle:block" />
                        </>
                    ) : (
                        <PanelLeft size={18} />
                    )}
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
