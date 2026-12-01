import { useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    Monitor,
    Moon,
    Play,
    Square,
    Sun,
    Volume2,
} from "lucide-react";

import SettingRow from "./SettingRow";
import ProviderKeysSettings from "./ProviderKeysSettings";

import { useSettings } from "../context/SettingsContext";
import { cancelSpeech, speakResponse } from "../utils/speechSynthesis";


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

        speechPreferences,
        setSpeechPreferences,

        requestNotifications,
        clearHistory,
    } = useSettings();

    const [voices, setVoices] = useState([]);
    const [speechSupported] = useState(() =>
        typeof window !== "undefined"
        && Boolean(window.speechSynthesis)
        && typeof window.SpeechSynthesisUtterance === "function"
    );
    const [voiceTestState, setVoiceTestState] = useState("idle");
    const voiceTestRunRef = useRef(0);

    useEffect(() => {
        const synthesis = window.speechSynthesis;
        if (!synthesis || typeof window.SpeechSynthesisUtterance !== "function") {
            return undefined;
        }

        const refreshVoices = () => {
            setVoices(synthesis.getVoices().slice().sort((a, b) =>
                a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name)
            ));
        };
        refreshVoices();
        synthesis.addEventListener?.("voiceschanged", refreshVoices);
        return () => synthesis.removeEventListener?.("voiceschanged", refreshVoices);
    }, []);

    const updateSpeechPreferences = (updates) => {
        setSpeechPreferences((current) => ({ ...current, ...updates }));
    };

    const toggleVoiceTest = () => {
        if (voiceTestState === "loading" || voiceTestState === "speaking") {
            voiceTestRunRef.current += 1;
            cancelSpeech();
            setVoiceTestState("idle");
            return;
        }
        if (!speechSupported) return;

        const runId = ++voiceTestRunRef.current;
        const sample = speechPreferences.language === "hi"
            ? "नमस्ते! आज AXEL आपकी मदद के लिए तैयार है।"
            : speechPreferences.language === "en"
                ? "Hello. AXEL is ready to help."
                : "नमस्ते! Hello, AXEL is ready to help.";
        setVoiceTestState("loading");
        speakResponse(sample, speechPreferences, {
            onStart: () => {
                if (voiceTestRunRef.current === runId) setVoiceTestState("speaking");
            },
            onEnd: () => {
                if (voiceTestRunRef.current === runId) setVoiceTestState("done");
            },
            onError: (error) => {
                console.warn("Voice preview failed", error?.name || "unknown");
                if (voiceTestRunRef.current === runId) setVoiceTestState("error");
            },
        });
    };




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


                <ProviderKeysSettings />


                {/* ================= SPEECH ================= */}

                <section className="mt-6">

                    <h3 className="
                        mb-2 px-2
                        text-xs font-semibold
                        uppercase tracking-wider
                        text-[#78716C]
                        dark:text-[#9E9790]
                    ">
                        Speech
                    </h3>

                    <div className="rounded-2xl border border-[#E5E0D8] bg-white p-4 dark:border-[#36322E] dark:bg-[#211F1D]">
                        <p className="mb-4 text-sm text-[#78716C] dark:text-[#9E9790]">
                            AXEL uses your browser and operating system voices. Auto chooses a voice for each sentence; mixed Hindi and English sentences stay together to avoid choppy mid-sentence voice changes.
                        </p>

                        {!speechSupported && (
                            <p className="mb-4 rounded-xl bg-[#F3F1EC] px-3 py-2 text-sm text-[#78716C] dark:bg-[#2B2825] dark:text-[#C4BDB5]">
                                Speech synthesis is not available in this browser.
                            </p>
                        )}

                        <label className="mb-4 block">
                            <span className="mb-1.5 block text-sm font-medium text-[#1C1917] dark:text-[#F5F3EF]">
                                Preferred voice
                            </span>
                            <select
                                value={speechPreferences.voiceURI}
                                onChange={(event) => updateSpeechPreferences({ voiceURI: event.target.value })}
                                disabled={!speechSupported}
                                className="w-full rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#1C1917] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:opacity-50 dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF]"
                            >
                                <option value="">Automatic (recommended)</option>
                                {voices.map((voice) => (
                                    <option key={voice.voiceURI} value={voice.voiceURI}>
                                        {voice.name} — {voice.lang}{voice.localService ? " · On device" : " · Network"}
                                    </option>
                                ))}
                            </select>
                            {voices.length === 0 && speechSupported && (
                                <span className="mt-1.5 block text-xs text-[#78716C] dark:text-[#9E9790]">
                                    Waiting for voices from the browser. Automatic selection will be used in the meantime.
                                </span>
                            )}
                        </label>

                        <label className="mb-5 block">
                            <span className="mb-1.5 block text-sm font-medium text-[#1C1917] dark:text-[#F5F3EF]">
                                Language preference
                            </span>
                            <select
                                value={speechPreferences.language}
                                onChange={(event) => updateSpeechPreferences({ language: event.target.value })}
                                disabled={!speechSupported}
                                className="w-full rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#1C1917] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:opacity-50 dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF]"
                            >
                                <option value="auto">Auto detect</option>
                                <option value="hi">Hindi</option>
                                <option value="en">English</option>
                            </select>
                        </label>

                        <div className="space-y-4">
                            {[
                                { key: "rate", label: "Speaking speed", min: 0.8, max: 1.15, step: 0.01, display: `${Number(speechPreferences.rate).toFixed(2)}×` },
                                { key: "pitch", label: "Pitch", min: 0.7, max: 1.2, step: 0.01, display: Number(speechPreferences.pitch).toFixed(2) },
                                { key: "volume", label: "Volume", min: 0, max: 1, step: 0.01, display: `${Math.round(speechPreferences.volume * 100)}%` },
                            ].map((setting) => (
                                <label key={setting.key} className="block">
                                    <span className="mb-1 flex items-center justify-between text-sm text-[#1C1917] dark:text-[#F5F3EF]">
                                        <span>{setting.label}</span>
                                        <span className="tabular-nums text-xs text-[#78716C] dark:text-[#9E9790]">{setting.display}</span>
                                    </span>
                                    <input
                                        type="range"
                                        min={setting.min}
                                        max={setting.max}
                                        step={setting.step}
                                        value={speechPreferences[setting.key]}
                                        onChange={(event) => updateSpeechPreferences({ [setting.key]: Number(event.target.value) })}
                                        disabled={!speechSupported}
                                        aria-label={setting.label}
                                        className="h-2 w-full cursor-pointer accent-[#0F766E] disabled:opacity-50"
                                    />
                                </label>
                            ))}
                        </div>

                        <div className="mt-5 flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={toggleVoiceTest}
                                disabled={!speechSupported}
                                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#0D645D] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {voiceTestState === "loading" || voiceTestState === "speaking"
                                    ? <Square size={15} />
                                    : <Play size={16} />}
                                {voiceTestState === "loading" || voiceTestState === "speaking" ? "Stop preview" : "Test voice"}
                            </button>
                            {voiceTestState === "done" && <span className="text-sm text-[#0F766E] dark:text-[#5EEAD4]">Preview complete</span>}
                            {voiceTestState === "error" && <span role="alert" className="text-sm text-red-600 dark:text-red-400">The selected voice could not play.</span>}
                        </div>

                        <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-[#78716C] dark:text-[#9E9790]">
                            <Volume2 size={15} className="mt-0.5 shrink-0" />
                            Voice quality and available languages depend on the browser and installed system voices. One voice cannot guarantee perfect pronunciation of every mixed-language technical term; a neural speech service would be needed for more consistent code-switching.
                        </p>
                    </div>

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
