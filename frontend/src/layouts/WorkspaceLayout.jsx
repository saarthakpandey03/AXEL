import { useEffect, useRef, useState } from "react";
import { Home, Menu, Sparkles, X, MessageCircleDashed, Code2, FileText, Braces, Lightbulb } from "lucide-react";
import { useNavigate } from "react-router-dom";
import SearchModal from "../components/workspace/SearchModal";
import Sidebar from "../components/workspace/Sidebar";
import WorkspaceHeader from "../components/workspace/WorkspaceHeader";
import ChatWindow from "../components/chat/ChatWindow";
import ChatInput from "../components/chat/ChatInput";
import WelcomeScreen from "../components/chat/WelcomeScreen";
import ThemeToggle from "../components/ThemeToggle";
import ProfileModal from "../profile/ProfileModal";
import { getAccountStorageKey } from "../utils/accountStorage";
import { endSession } from "../services/authApi";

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
  const composer = useRef(null);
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
    const activeKey = getAccountStorageKey("active_chat_id");
    if (activeKey) localStorage.setItem(activeKey, selectedId);

    if (chat.sessionId) {
      const sessionKey = getAccountStorageKey("session_id");
      if (sessionKey) localStorage.setItem(sessionKey, chat.sessionId);
    } else {
      const sessionKey = getAccountStorageKey("session_id");
      if (sessionKey) localStorage.removeItem(sessionKey);
    }

    const messagesKey = getAccountStorageKey("axel_messages");
    if (messagesKey) localStorage.setItem(messagesKey, JSON.stringify(chatMessages));

    setMobileSidebarOpen(false);
  };

  // =================================================
  // LOGOUT
  // =================================================

  const handleLogout = async () => {
    await endSession();
    window.location.replace("/signin");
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
                {isTyping ? <WelcomeScreen /> : <div className="w-full max-w-2xl py-6">
                  <WelcomeScreen />
                  <h2 className="mt-8 text-center text-sm font-medium text-[#78716C] dark:text-[#9E9790]">What would you like to do?</h2>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      [Code2, "Code", "Help me write or debug some code."],
                      [FileText, "Summarize", "Summarize a document or explain a topic."],
                      [Braces, "JSON & Formatting", "Convert data into clean JSON or another format."],
                      [Lightbulb, "Brainstorm", "Help me generate ideas and explore possibilities."],
                    ].map(([Icon, title, prompt]) => <button key={title} type="button" onClick={() => composer.current?.setDraft(prompt)} className="flex min-h-20 items-start gap-3 rounded-2xl border border-[#E5E0D8] bg-white p-4 text-left transition hover:border-[#0F766E] hover:bg-[#E6F2F0] dark:border-[#36322E] dark:bg-[#242220] dark:hover:bg-[#2B302E]"><Icon size={18} className="mt-0.5 shrink-0 text-[#0F766E] dark:text-[#14B8A6]"/><span><span className="block text-sm font-semibold text-[#1C1917] dark:text-[#F5F3EF]">{title}</span><span className="mt-1 block text-xs text-[#78716C] dark:text-[#9E9790]">{prompt}</span></span></button>)}
                  </div>
                </div>}
              </div>
            </div>
          )}

          {/* CHAT WINDOW */}
          {hasMessages && (
            <ChatWindow
              key={activeChatId || "no-active-chat"}
              messages={messages}
              isTyping={isTyping}
              onEdit={(message, text) => {
                const index = messages.findIndex((item) => item.id === message.id);
                if (index < 0 || !composer.current || isTyping) return;
                const prefix = messages.slice(0, index);
                setMessages(prefix);
                saveMessagesForChat(activeChatId, prefix);
                composer.current.resend(text, message);
              }}
              onRetry={(assistant) => {
                const index = messages.findIndex((item) => item.id === assistant.id);
                const user = messages[index - 1];
                if (index < 1 || user?.role !== "user" || !composer.current || isTyping) return;
                if (assistant.type === "image") {
                  composer.current.retryImage(user, assistant);
                  return;
                }
                const prefix = messages.slice(0, index - 1);
                setMessages(prefix);
                saveMessagesForChat(activeChatId, prefix);
                composer.current.resend(user.content, user);
              }}
              onEditImage={(message) => composer.current?.loadImageForEditing(message.imageUrl)}
              onSwitchToNvidia={(assistant) => {
                const index = messages.findIndex((item) => item.id === assistant.id);
                const user = messages[index - 1];
                if (index > 0 && user?.role === "user") {
                  composer.current?.switchImageToNvidia(user, assistant);
                }
              }}
            />
          )}

          {/* CHAT INPUT */}
          <div className="w-full shrink-0">
            <ChatInput
              ref={composer}
              key={chatGeneration}
              messages={messages}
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
