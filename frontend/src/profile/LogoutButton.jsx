import { LogOut } from "lucide-react";
import { endSession } from "../services/authApi";

const LogoutButton = ({
    onLogout,
}) => {
    const handleLogout = async () => {
        await endSession();

        if (onLogout) {
            onLogout();
        } else {
            window.location.replace(
                "/signin"
            );
        }
    };

    return (
        <div className="border-t border-[#E5E0D8] p-3 dark:border-[#36322E]">
            <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-red-500 transition hover:bg-red-500/10"
            >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/10">
                    <LogOut size={18} />
                </div>

                <div className="text-left">
                    <p className="text-sm font-medium">
                        Log out
                    </p>

                    <p className="text-xs text-red-400/60">
                        Sign out of AXEL
                    </p>
                </div>
            </button>
        </div>
    );
};

export default LogoutButton;
