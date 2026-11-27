import {
    Moon,
    Sun,
    Monitor,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";

const ThemeSection = () => {
    const { theme, setTheme } = useSettings();
    const isDark = theme === "dark";

    const handleThemeToggle = () => {
        setTheme(isDark ? "light" : "dark");
    };

    return (
        <div className="space-y-3 p-5 sm:p-6 text-[#1C1917] dark:text-[#F5F3EF]">

            {/* =================================================
                THEME TOGGLE
            ================================================= */}

            <div
                className="
                    flex
                    items-center
                    justify-between
                    rounded-2xl
                    border
                    border-[#E5E0D8]
                    bg-[#F3F1EC]/60
                    p-4
                    dark:border-[#36322E]
                    dark:bg-[#211F1D]
                "
            >

                <div className="flex items-center gap-3">

                    <div
                        className="
                            flex
                            h-9
                            w-9
                            items-center
                            justify-center
                            rounded-xl
                            bg-[#FAF9F6]
                            dark:bg-[#181716]
                        "
                    >
                        {isDark ? (
                            <Moon
                                size={18}
                                className="text-[#14B8A6]"
                            />
                        ) : (
                            <Sun
                                size={18}
                                className="text-[#0F766E]"
                            />
                        )}
                    </div>


                    <div>

                        <p
                            className="
                                text-sm
                                font-medium
                                text-[#1C1917]
                                dark:text-[#F5F3EF]
                            "
                        >
                            Theme
                        </p>

                        <p className="text-xs text-[#78716C] dark:text-[#9E9790]">
                            {isDark ? "Dark mode" : "Light mode"}
                        </p>

                    </div>

                </div>


                {/* TOGGLE */}

                <button
                    type="button"
                    onClick={handleThemeToggle}
                    className={`
                        relative
                        h-7
                        w-12
                        rounded-full
                        p-1
                        transition-colors cursor-pointer
                        ${
                            isDark
                                ? "bg-[#14B8A6]"
                                : "bg-[#DFD9CE]"
                        }
                    `}
                >

                    <span
                        className={`
                            flex
                            h-5
                            w-5
                            items-center
                            justify-center
                            rounded-full
                            bg-white
                            shadow-xs
                            transition-transform
                            ${
                                isDark
                                    ? "translate-x-5"
                                    : "translate-x-0"
                            }
                        `}
                    >
                        {isDark ? (
                            <Moon
                                size={12}
                                className="text-[#181716]"
                            />
                        ) : (
                            <Sun
                                size={12}
                                className="text-[#0F766E]"
                            />
                        )}
                    </span>

                </button>

            </div>


            {/* =================================================
                INTERFACE
            ================================================= */}

            <div
                className="
                    flex
                    items-center
                    gap-3
                    rounded-2xl
                    border
                    border-[#E5E0D8]
                    bg-[#F3F1EC]/60
                    p-4
                    dark:border-[#36322E]
                    dark:bg-[#211F1D]
                "
            >

                <div
                    className="
                        flex
                        h-9
                        w-9
                        items-center
                        justify-center
                        rounded-xl
                        bg-[#FAF9F6]
                        dark:bg-[#181716]
                    "
                >
                    <Monitor
                        size={18}
                        className="text-[#78716C] dark:text-[#9E9790]"
                    />
                </div>


                <div>

                    <p
                        className="
                            text-sm
                            font-medium
                            text-[#1C1917]
                            dark:text-[#F5F3EF]
                        "
                    >
                        Interface
                    </p>

                    <p className="text-xs text-[#78716C] dark:text-[#9E9790]">
                        Customize workspace layout
                    </p>

                </div>

            </div>

        </div>
    );
};

export default ThemeSection;
