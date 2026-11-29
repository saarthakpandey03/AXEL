import {
    MessageCircleDashed,
    Home,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import ThemeToggle from "../ThemeToggle";

const WorkspaceHeader = ({ onSettings }) => {
    const navigate = useNavigate();

    return (
        <header
            className="
                flex
                h-16
                axel-workspace-header
                shrink-0
                items-center
                justify-between
                border-b
                border-[#E5E0D8]
                bg-[#FAF9F6]
                text-[#1C1917]
                dark:border-[#36322E]
                dark:bg-[#181716]
                dark:text-[#F5F3EF]
                px-5
                sm:h-18
                sm:px-6
                lg:px-8
            "
        >

            {/* =================================================
                LEFT
            ================================================= */}

            <div className="min-w-0">

                <h1
                    className="
                        text-lg
                        font-bold
                        tracking-tight
                        text-[#1C1917]
                        dark:text-[#F5F3EF]
                        sm:text-xl
                    "
                >
                    AXEL
                </h1>

                <p
                    className="
                        hidden
                        text-xs
                        font-medium
                        text-[#78716C]
                        dark:text-[#9E9790]
                        sm:block
                    "
                >
                    AI Workspace
                </p>

            </div>


            {/* =================================================
                RIGHT
            ================================================= */}

            <div className="flex shrink-0 items-center gap-1.5">

                <button
                    type="button"
                    onClick={() => navigate("/")}
                    title="Home"
                    aria-label="Go to home"
                    className="
                        flex
                        shrink-0
                        items-center
                        justify-center
                        h-9 w-9
                        rounded-xl
                        text-[#78716C]
                        transition-colors
                        hover:bg-[#F3F1EC]
                        hover:text-[#1C1917]
                        dark:text-[#9E9790]
                        dark:hover:bg-[#2B2825]
                        dark:hover:text-[#F5F3EF]
                    "
                >
                    <Home size={18} />
                </button>

                <ThemeToggle />

                <button
                    type="button"
                    onClick={onSettings}
                    aria-label="Settings"
                    title="Settings"
                    className="
                        flex
                        shrink-0
                        items-center
                        justify-center
                        h-9 w-9
                        rounded-xl
                        text-[#78716C]
                        transition-colors
                        hover:bg-[#F3F1EC]
                        hover:text-[#1C1917]
                        dark:text-[#9E9790]
                        dark:hover:bg-[#2B2825]
                        dark:hover:text-[#F5F3EF]
                    "
                >
                    <MessageCircleDashed size={18} />
                </button>

            </div>

        </header>
    );
};

export default WorkspaceHeader;
