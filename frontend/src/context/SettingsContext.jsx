import {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";
import { DEFAULT_SPEECH_PREFERENCES } from "../utils/speechSynthesis";
import { removeAccountStorageItem } from "../utils/accountStorage";

const SettingsContext = createContext(null);

const getStoredBoolean = (key, defaultValue) => {
    const value = localStorage.getItem(key);

    if (value === null) {
        return defaultValue;
    }

    return value === "true";
};

export const SettingsProvider = ({ children }) => {

    const [theme, setTheme] = useState(
        () => localStorage.getItem("axel_theme") || "dark"
    );

    const [enterToSend, setEnterToSend] = useState(() =>
        getStoredBoolean("axel_enter_to_send", true)
    );

    const [typingAnimation, setTypingAnimation] = useState(() =>
        getStoredBoolean("axel_typing_animation", true)
    );

    const [autoScroll, setAutoScroll] = useState(() =>
        getStoredBoolean("axel_auto_scroll", true)
    );

    const [desktopNotifications, setDesktopNotifications] = useState(() =>
        getStoredBoolean("axel_desktop_notifications", false)
    );

    const [sound, setSound] = useState(() =>
        getStoredBoolean("axel_notification_sound", false)
    );

    const [saveHistory, setSaveHistory] = useState(() =>
        getStoredBoolean("axel_save_history", true)
    );

    const [speechPreferences, setSpeechPreferences] = useState(() => {
        try {
            const stored = JSON.parse(localStorage.getItem("axel_speech_preferences") || "{}");
            return {
                ...DEFAULT_SPEECH_PREFERENCES,
                voiceURI: typeof stored.voiceURI === "string" ? stored.voiceURI : DEFAULT_SPEECH_PREFERENCES.voiceURI,
                language: ["auto", "hi", "en"].includes(stored.language) ? stored.language : DEFAULT_SPEECH_PREFERENCES.language,
                rate: typeof stored.rate === "number" && Number.isFinite(stored.rate) ? Math.min(1.15, Math.max(0.8, stored.rate)) : DEFAULT_SPEECH_PREFERENCES.rate,
                pitch: typeof stored.pitch === "number" && Number.isFinite(stored.pitch) ? Math.min(1.2, Math.max(0.7, stored.pitch)) : DEFAULT_SPEECH_PREFERENCES.pitch,
                volume: typeof stored.volume === "number" && Number.isFinite(stored.volume) ? Math.min(1, Math.max(0, stored.volume)) : DEFAULT_SPEECH_PREFERENCES.volume,
            };
        } catch {
            return DEFAULT_SPEECH_PREFERENCES;
        }
    });


    /* ================= THEME ================= */

    useEffect(() => {
        const root = document.documentElement;
        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const applyTheme = () => {
            const isDark = theme === "dark" || (theme === "system" && media.matches);
            root.classList.toggle("dark", isDark);
            root.classList.toggle("light", !isDark);
            root.style.colorScheme = isDark ? "dark" : "light";
        };
        applyTheme();
        localStorage.setItem("axel_theme", theme);
        if (theme === "system") {
            media.addEventListener("change", applyTheme);
            return () => media.removeEventListener("change", applyTheme);
        }
    }, [theme]);


    /* ================= SAVE SETTINGS ================= */

    useEffect(() => {
        localStorage.setItem(
            "axel_enter_to_send",
            String(enterToSend)
        );
    }, [enterToSend]);


    useEffect(() => {
        localStorage.setItem(
            "axel_typing_animation",
            String(typingAnimation)
        );
    }, [typingAnimation]);


    useEffect(() => {
        localStorage.setItem(
            "axel_auto_scroll",
            String(autoScroll)
        );
    }, [autoScroll]);


    useEffect(() => {
        localStorage.setItem(
            "axel_desktop_notifications",
            String(desktopNotifications)
        );
    }, [desktopNotifications]);


    useEffect(() => {
        localStorage.setItem(
            "axel_notification_sound",
            String(sound)
        );
    }, [sound]);


    useEffect(() => {
        localStorage.setItem(
            "axel_save_history",
            String(saveHistory)
        );
    }, [saveHistory]);


    useEffect(() => {
        localStorage.setItem(
            "axel_speech_preferences",
            JSON.stringify(speechPreferences)
        );
    }, [speechPreferences]);


    /* ================= NOTIFICATIONS ================= */

    const requestNotifications = async () => {

        if (!("Notification" in window)) {
            return false;
        }

        if (Notification.permission === "granted") {
            return true;
        }

        if (Notification.permission === "denied") {
            return false;
        }

        const permission =
            await Notification.requestPermission();

        return permission === "granted";
    };


    const notify = (title, body) => {

        if (
            desktopNotifications &&
            "Notification" in window &&
            Notification.permission === "granted"
        ) {
            new Notification(title, {
                body,
            });
        }

        if (sound) {
            playNotificationSound();
        }
    };


    const playNotificationSound = () => {

        try {

            const AudioContext =
                window.AudioContext ||
                window.webkitAudioContext;

            if (!AudioContext) return;

            const audioContext = new AudioContext();

            const oscillator =
                audioContext.createOscillator();

            const gain =
                audioContext.createGain();

            oscillator.connect(gain);
            gain.connect(audioContext.destination);

            oscillator.frequency.value = 700;
            oscillator.type = "sine";

            gain.gain.setValueAtTime(
                0.08,
                audioContext.currentTime
            );

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                audioContext.currentTime + 0.15
            );

            oscillator.start();

            oscillator.stop(
                audioContext.currentTime + 0.15
            );

        } catch (error) {
            console.warn("Notification sound failed", error?.name || "unknown");
        }
    };


    /* ================= CLEAR HISTORY ================= */

    const clearHistory = () => {

        removeAccountStorageItem("axel_messages");
        removeAccountStorageItem("axel_recent_chats");
    };


    return (
        <SettingsContext.Provider
            value={{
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
                notify,

                clearHistory,
            }}
        >
            {children}
        </SettingsContext.Provider>
    );
};


export const useSettings = () => {

    const context = useContext(SettingsContext);

    if (!context) {
        throw new Error(
            "useSettings must be used inside SettingsProvider"
        );
    }

    return context;
};
