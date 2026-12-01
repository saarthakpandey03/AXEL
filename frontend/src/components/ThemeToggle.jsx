import { Moon, Sun } from "lucide-react";
import { useSettings } from "../context/SettingsContext";

const ThemeToggle = ({ className = "" }) => {
    const { theme, setTheme } = useSettings();
    const isDark = theme === "dark" || (
        theme === "system" && typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
    );
    const nextTheme = isDark ? "light" : "dark";

    return (
        <button
            type="button"
            onClick={() => setTheme(nextTheme)}
            aria-label={`Switch to ${nextTheme} mode`}
            title={`Switch to ${nextTheme} mode`}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#78716C] transition-colors hover:bg-[#F3F1EC] hover:text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF] dark:focus-visible:ring-[#14B8A6] ${className}`}
        >

            
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            <span className="sr-only">Current theme: {theme}</span>
        </button>
    );

};

export default ThemeToggle;
