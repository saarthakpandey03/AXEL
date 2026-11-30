import { useEffect, useState } from "react";
import { Home, Menu, Sparkles, X, MessageCircleDashed } from "lucide-react";
import { useNavigate } from "react-router-dom";
import SearchModal from "../components/workspace/SearchModal";
import Sidebar from "../components/workspace/Sidebar";
import WorkspaceHeader from "../components/workspace/WorkspaceHeader";
import ChatWindow from "../components/chat/ChatWindow";
import ChatInput from "../components/chat/ChatInput";
import WelcomeScreen from "../components/chat/WelcomeScreen";
import ThemeToggle from "../components/ThemeToggle";
import ProfileModal from "../profile/ProfileModal";

const WorkspaceLayout = ({
  messages,
  setMessages,
  isTyping,
  setChatLoading,
  saveMessagesForChat,
  typingAnimation,
  recentChats,
  setRecentChats,
  onNewChat,
  activeChatId,
  setActiveChatId,
  activeChatIdRef,
  onDeleteChat,
  chatGeneration,
}) => {
  // =================================================
  // SIDEBAR STATE
  // =================================================

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem("axel_sidebar_collapsed") === "true";
  });

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("axel_sidebar_collapsed", String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const navigate = useNavigate();

  // =================================================
  // CHAT STATE
  // =================================================

  const hasMessages = messages.length > 0;

  // =================================================
  // OPEN RECENT CHAT
  // =================================================

  const handleSelectChat = (chat) => {
    const chatMessages = chat.messages || [];
    const selectedId = chat.sessionId || chat.id;

    setMessages(chatMessages);
    setActiveChatId(selectedId);
    localStorage.setItem("active_chat_id", selectedId);

    if (chat.sessionId) {
      localStorage.setItem("session_id", chat.sessionId);
    } else {
      localStorage.removeItem("session_id");
    }

    localStorage.setItem("axel_messages", JSON.stringify(chatMessages));

    setMobileSidebarOpen(false);
  };

  // =================================================
  // LOGOUT
  // =================================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("session_id");
    localStorage.removeItem("axel_messages");
    localStorage.removeItem("active_chat_id");

    window.location.href = "/signin";
  };

  return (
    <div
      className="
        flex h-dvh w-full overflow-hidden
        bg-[#FAF9F6] text-[#1C1917] transition-colors duration-200 dark:bg-[#181716] dark:text-[#F5F3EF]
      "
    >
      {/* =================================================
          DESKTOP SIDEBAR
      ================================================= */}

      <div className="hidden h-full shrink-0 lg:flex">
        <Sidebar
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          onNewChat={() => { onNewChat(); setSearchOpen(false); }}
          onSearch={() => setSearchOpen(true)}
          recentChats={recentChats}
          onSelectChat={handleSelectChat}
          setRecentChats={setRecentChats}
          onLogout={handleLogout}
          activeChatId={activeChatId}
          onDeleteChat={onDeleteChat}
        />
      </div>

      {/* =================================================
          MOBILE SIDEBAR
      ================================================= */}

      {mobileSidebarOpen && (
        <>
          {/* Overlay */}
          <div
            className="
              fixed
              inset-0
              z-[60]
              bg-[#1C1917]/30
              backdrop-blur-xs
              lg:hidden
              dark:bg-[#121110]/75
            "
            onClick={() => setMobileSidebarOpen(false)}
          />

          {/* Drawer */}
          <div
            className="
              fixed
              inset-y-0
              left-0
              z-[70]
              w-[min(86vw,260px)]
              border-r
              border-[#E5E0D8]
              bg-[#F3F1EC] text-[#1C1917]
              shadow-xl
              transition-colors
              lg:hidden
              dark:border-[#36322E] dark:bg-[#211F1D] dark:text-[#F5F3EF]
            "
          >
            <div className="flex h-full flex-col">
              {/* Drawer Header */}
              <div
                className="
                  flex
                  items-center
                  justify-between
                  border-b
                  border-[#E5E0D8] dark:border-[#36322E]
                  p-4
                "
              >
                <span
                  className="
                    flex
                    items-center
                    gap-2
                    text-base
                    font-bold
                    text-[#1C1917] dark:text-[#F5F3EF]
                  "
                >
                  <Sparkles size={18} className="text-[#0F766E] dark:text-[#14B8A6]" />
                  AXEL
                </span>

                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="
                    rounded-lg
                    p-1.5
                    text-[#78716C]
                    transition-colors
                    hover:bg-[#EAE6DF]
                    hover:text-[#1C1917]
                    dark:text-[#9E9790]
                    dark:hover:bg-[#2B2825]
                    dark:hover:text-[#F5F3EF]
                  "
                >
                  <X size={18} />
                </button>
              </div>

              {/* Sidebar content */}
              <div className="min-h-0 flex-1">
                <Sidebar
                  collapsed={false}
                  setCollapsed={() => {}}
                  onNewChat={() => { onNewChat(); setMobileSidebarOpen(false); setSearchOpen(false); }}
                  onSearch={() => setSearchOpen(true)}
                  recentChats={recentChats}
                  onSelectChat={handleSelectChat}
                  setRecentChats={setRecentChats}
                  onLogout={handleLogout}
                  activeChatId={activeChatId}
                  onDeleteChat={onDeleteChat}
                  mobile
                />
              </div>
            </div>
          </div>
        </>
      )}

      {/* =================================================
          MAIN AREA
      ================================================= */}

      <div
        className="
          flex
          min-w-0
          flex-1
          flex-col
          axel-chat-canvas
          bg-[#FAF9F6] dark:bg-[#181716]
        "
      >
        {/* =================================================
            MOBILE HEADER
        ================================================= */}

        <div
          className="
            flex
            h-14
            shrink-0
            items-center
            border-b
            border-[#E5E0D8] dark:border-[#36322E]
            axel-workspace-header
            bg-[#FAF9F6] dark:bg-[#181716]
            px-3
            lg:hidden
          "
        >
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="
              rounded-lg
              p-2
              text-[#44403C] dark:text-[#D4CECA]
              transition-colors
              hover:bg-[#F3F1EC] hover:text-[#1C1917]
              dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]
            "
          >
            <Menu size={20} />
          </button>

          <span
            className="
              ml-2
              flex
              items-center
              gap-2
              text-base
              font-bold
              text-[#1C1917] dark:text-[#F5F3EF]
            "
          >
            <Sparkles size={17} className="text-[#0F766E] dark:text-[#14B8A6]" />
            AXEL
          </span>

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => navigate("/")}
              aria-label="Go to home"
              title="Home"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#78716C] transition-colors hover:bg-[#F3F1EC] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]"
            >
              <Home size={18} />
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
              title="Settings"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#78716C] transition-colors hover:bg-[#F3F1EC] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]"
            >
              <MessageCircleDashed size={18} />
            </button>
          </div>
        </div>

        {/* =================================================
            DESKTOP HEADER
        ================================================= */}

        <div className="hidden lg:block">
          <WorkspaceHeader onSettings={() => setSettingsOpen(true)} />
        </div>

        {/* =================================================
            CHAT AREA
        ================================================= */}

        <main
          className="axel-chat-canvas relative flex min-h-0 flex-1 flex-col bg-[#FAF9F6] dark:bg-[#181716]"
        >
          {/* WELCOME SCREEN */}
          {!hasMessages && (
            <div className="flex min-h-0 flex-1 overflow-y-auto">
              <div className="mx-auto flex min-h-full w-full max-w-3xl items-center justify-center px-4 py-6 sm:px-6 sm:py-8">
                <WelcomeScreen />
              </div>
            </div>
          )}

          {/* CHAT WINDOW */}
          {hasMessages && (
            <ChatWindow
              messages={messages}
              isTyping={isTyping}
              setMessages={setMessages}
              setIsTyping={(loading) => setChatLoading(activeChatId, loading)}
              activeChatId={activeChatId}
              activeChatIdRef={activeChatIdRef}
              saveMessagesForChat={saveMessagesForChat}
            />
          )}

          {/* CHAT INPUT */}
          <div className="w-full shrink-0">
            <ChatInput
              key={chatGeneration}
              activeChatId={activeChatId}
              activeChatIdRef={activeChatIdRef}
              chatGeneration={chatGeneration}
              setActiveChatId={setActiveChatId}
              setChatLoading={setChatLoading}
              setMessages={setMessages}
              isTyping={isTyping}
              setRecentChats={setRecentChats}
              typingAnimation={typingAnimation}
              onManageApiKeys={() => setSettingsOpen(true)}
            />
          </div>
        </main>
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        recentChats={recentChats}
        onSelectChat={handleSelectChat}
      />

      {settingsOpen && (
        <ProfileModal
          initialView="settings"
          onClose={() => setSettingsOpen(false)}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
};

export default WorkspaceLayout;
