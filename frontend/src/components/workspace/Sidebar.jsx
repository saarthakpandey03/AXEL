import SidebarHeader from "./SidebarHeader";
import SidebarHistory from "./SidebarHistory";
import ProfileMenu from "./ProfileMenu";

const Sidebar = ({
    collapsed,
    setCollapsed,
    onNewChat,
    mobile,
    recentChats,
    onSearch,
    setRecentChats,
    onSelectChat,
    onLogout,
    activeChatId,
    onDeleteChat,
}) => {

    return (
        <aside
            className={`
                relative
                flex
                h-full
                shrink-0
                flex-col
                axel-sidebar
                bg-[#F3F1EC]
                text-[#1C1917]
                border-r
                border-[#E5E0D8]
                transition-all
                duration-200
                dark:bg-[#211F1D]
                dark:text-[#F5F3EF]
                dark:border-[#36322E]
                ${
                    collapsed
                        ? "w-20"
                        : "w-[260px]"
                }
            `}
        >

            {/* HEADER */}

            <SidebarHeader
                collapsed={collapsed}
                setCollapsed={setCollapsed}
                onSearch={onSearch}
                onNewChat={onNewChat}
                mobile={mobile}
            />


            {/* HISTORY */}

            <SidebarHistory
                collapsed={collapsed}
                recentChats={recentChats}
                setRecentChats={setRecentChats}
                onSelectChat={onSelectChat}
                activeChatId={activeChatId}
                onDeleteChat={onDeleteChat}
            />


            {/* PROFILE */}

            <ProfileMenu
                collapsed={collapsed}
                onLogout={onLogout}
            />

        </aside>
    );
};

export default Sidebar;
