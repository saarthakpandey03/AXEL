import {
    ArrowLeft,
    Monitor,
    Moon,
    Sun,
} from "lucide-react";

import SettingRow from "./SettingRow";

import { useSettings } from "../context/SettingsContext";


const Toggle = ({ enabled, onChange, label }) => {

    return (
        <button
            type="button"
            onClick={() => onChange(!enabled)}
            role="switch"
            aria-checked={enabled}
            aria-label={label}
            className={`
                relative h-6 w-11
                shrink-0 rounded-full
                transition-colors duration-200 cursor-pointer
                ${enabled
                    ? "bg-[#0F766E] dark:bg-[#14B8A6]"
                    : "bg-[#DFD9CE] dark:bg-[#36322E]"
                }
            `}
        >

            <span
                className={`
                    absolute top-1
                    h-4 w-4 rounded-full
                    bg-white shadow-xs
                    transition-all duration-200
                    ${enabled
                        ? "left-6"
                        : "left-1"
                    }
                `}
            />

        </button>
    );
};


const SettingsPanel = ({ onBack }) => {

    const {
        theme,
        setTheme,

        enterToSend,
        setEnterToSend,

        typingAnimation,
        setTypingAnimation,

        autoScroll,
        setAutoScroll,

        desktopNotifications,
        setDesktopNotifications,

        sound,
        setSound,

        saveHistory,
        setSaveHistory,

        requestNotifications,
        clearHistory,
    } = useSettings();




    const handleDesktopNotifications = async () => {

        if (!desktopNotifications) {

            const granted =
                await requestNotifications();

            if (!granted) {
                return;
            }
        }

        setDesktopNotifications(
            !desktopNotifications
        );
    };


    const handleClearHistory = () => {

        const confirmed =
            window.confirm(
                "Clear all saved conversations?"
            );

        if (!confirmed) return;

        clearHistory();

        window.location.reload();
    };


    return (

<div className="flex min-h-0 flex-1 flex-col border-[#E5E0D8] bg-[#FAF9F6] text-[#1C1917] dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF]">
            {/* Header */}

            <div className="
                flex shrink-0 items-center gap-3
                border-b border-[#E5E0D8]
                px-5 py-4

                dark:border-[#36322E]
            ">

                <button
                    onClick={onBack}
                    className="
                        rounded-xl p-2
                        text-[#78716C]
                       
                        hover:bg-[#EAE6DF]
                        hover:text-[#1C1917]
                        dark:text-[#9E9790]
                        dark:hover:bg-[#2B2825]
                        dark:hover:text-[#F5F3EF]
                        transition-colors
                    "
                >
                    <ArrowLeft size={20} />
                </button>

                <div>

                    <h2 className="font-semibold text-[#1C1917] dark:text-[#F5F3EF]">
                        Settings
                    </h2>

                    <p className="text-xs text-[#78716C] dark:text-[#9E9790]">
                        Customize your AXEL workspace
                    </p>

                </div>

            </div>


            {/* Content */}

            <div className="
                min-h-0 flex-1
                overflow-y-auto
                p-3 sm:p-5
            ">

                {/* ================= THEME ================= */}

                <section>

                    <h3 className="
                        mb-2 px-2
                        text-xs font-semibold
                        uppercase tracking-wider
                        text-[#78716C]
                        dark:text-[#9E9790]
                    ">
                        Theme
                    </h3>


                    <div className="
                        grid grid-cols-3 gap-2
                        rounded-2xl
                        border border-[#E5E0D8]
                        bg-[#F3F1EC] p-2
                        dark:border-[#36322E]
                        dark:bg-[#211F1D]
                    ">

                        <button aria-pressed={theme === "light"}
                            onClick={() => setTheme("light")}
                            className={`
                                flex flex-col
                                items-center gap-2
                                rounded-xl p-3
                                transition-all cursor-pointer
                                ${
                                    theme === "light"
                                        ? "bg-white text-[#0F766E] border border-[#0F766E]/20 shadow-xs dark:bg-[#2E2B27] dark:text-[#14B8A6] dark:border-[#14B8A6]/30"
                                        : "text-[#78716C] hover:bg-white/60 hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2E2B27]/60 dark:hover:text-[#F5F3EF]"
                                }
                            `}
                        >
                            <Sun size={19} />
                            <span className="text-xs font-medium">
                                Light
                            </span>
                        </button>


                        <button aria-pressed={theme === "dark"}
                            onClick={() => setTheme("dark")}
                            className={`
                                flex flex-col
                                items-center gap-2
                                rounded-xl p-3
                                transition-all cursor-pointer
                                ${
                                    theme === "dark"
                                        ? "bg-white text-[#0F766E] border border-[#0F766E]/20 shadow-xs dark:bg-[#2E2B27] dark:text-[#14B8A6] dark:border-[#14B8A6]/30"
                                        : "text-[#78716C] hover:bg-white/60 hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2E2B27]/60 dark:hover:text-[#F5F3EF]"
                                }
                            `}
                        >
                            <Moon size={19} />
                            <span className="text-xs font-medium">
                                Dark
                            </span>
                        </button>


                        <button aria-pressed={theme === "system"}
                            onClick={() => setTheme("system")}
                            className={`
                                flex flex-col
                                items-center gap-2
                                rounded-xl p-3
                                transition-all cursor-pointer
                                ${
                                    theme === "system"
                                        ? "bg-white text-[#0F766E] border border-[#0F766E]/20 shadow-xs dark:bg-[#2E2B27] dark:text-[#14B8A6] dark:border-[#14B8A6]/30"
                                        : "text-[#78716C] hover:bg-white/60 hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2E2B27]/60 dark:hover:text-[#F5F3EF]"
                                }
                            `}
                        >
                            <Monitor size={19} />
                            <span className="text-xs font-medium">
                                System
                            </span>
                        </button>

                    </div>

                </section>


                {/* ================= CHAT ================= */}

                <section className="mt-6">

                    <h3 className="
                        mb-2 px-2
                        text-xs font-semibold
                        uppercase tracking-wider
                        text-[#78716C]
                        dark:text-[#9E9790]
                    ">
                        Chat
                    </h3>


                    <SettingRow
                        title="Enter to send"
                        description="Press Enter to send messages"
                    >
                        <Toggle
                            enabled={enterToSend}
                            onChange={setEnterToSend}
                            label="Enter to send"
                        />
                    </SettingRow>


                    <SettingRow
                        title="Typing animation"
                        description="Show AXEL thinking animation"
                    >
                        <Toggle
                            enabled={typingAnimation}
                            onChange={setTypingAnimation}
                            label="Typing animation"
                        />
                    </SettingRow>


                    <SettingRow
                        title="Auto scroll"
                        description="Automatically scroll to new messages"
                    >
                        <Toggle
                            enabled={autoScroll}
                            onChange={setAutoScroll}
                            label="Auto scroll"
                        />
                    </SettingRow>

                </section>


                {/* ================= NOTIFICATIONS ================= */}

                <section className="mt-6">

                    <h3 className="
                        mb-2 px-2
                        text-xs font-semibold
                        uppercase tracking-wider
                        text-[#78716C]
                        dark:text-[#9E9790]
                    ">
                        Notifications
                    </h3>


                    <SettingRow
                        title="Desktop notifications"
                        description="Notify when AXEL finishes a response"
                    >
                        <Toggle
                            enabled={desktopNotifications}
                            onChange={handleDesktopNotifications}
                            label="Desktop notifications"
                        />
                    </SettingRow>


                    <SettingRow
                        title="Notification sound"
                        description="Play a sound when AXEL responds"
                    >
                        <Toggle
                            enabled={sound}
                            onChange={setSound}
                            label="Notification sound"
                        />
                    </SettingRow>

                </section>


                {/* ================= PRIVACY ================= */}

                <section className="mt-6">

                    <h3 className="
                        mb-2 px-2
                        text-xs font-semibold
                        uppercase tracking-wider
                        text-[#78716C]
                        dark:text-[#9E9790]
                    ">
                        Privacy & Data
                    </h3>


                    <SettingRow
                        title="Save chat history"
                        description="Keep conversations after refresh"
                    >
                        <Toggle
                            enabled={saveHistory}
                            onChange={setSaveHistory}
                            label="Save chat history"
                        />
                    </SettingRow>


                    <button
                        onClick={handleClearHistory}
                        className="
                            mt-2 flex w-full
                            items-center justify-between
                            rounded-2xl px-4 py-4
                            text-left
                            transition-colors
                            hover:bg-red-500/10 cursor-pointer
                        "
                    >

                        <div>

                            <p className="font-medium text-red-600 dark:text-red-400">
                                Clear conversations
                            </p>

                            <p className="mt-1 text-sm text-[#78716C] dark:text-[#9E9790]">
                                Delete locally saved chat history
                            </p>

                        </div>

                    </button>

                </section>

            </div>

        </div>
    );
};

export default SettingsPanel;
