import { useState } from "react";
import { ChevronUp } from "lucide-react";

import ProfileModal from "../../profile/ProfileModal";

const ProfileMenu = ({
    collapsed,
    onLogout,
}) => {

    const [open, setOpen] = useState(false);

    // ================= USER DATA =================

    const userData = JSON.parse(
        localStorage.getItem("user") || "{}"
    );

    const userName =
        userData.name ||
        userData.username ||
        userData.full_name ||
        "User";

    const initial =
        userName.charAt(0).toUpperCase();


    return (
        <>
            {/* ================= PROFILE BUTTON ================= */}

            <div
                className="
                    axel-sidebar-header
                    border-t
                    border-[#E5E0D8]
                    p-3
                    dark:border-[#36322E]
                "
            >

                <button
                    onClick={() => setOpen(true)}
                    className={`
                        axel-sidebar-profile
                        flex
                        w-full
                        items-center
                        rounded-xl
                        border
                        border-[#E5E0D8]
                        bg-white
                        text-[#1C1917]
                        transition-colors
                        duration-150
                        hover:bg-[#EAE6DF]

                        dark:border-[#36322E]
                        dark:bg-[#242220]
                        dark:text-[#F5F3EF]
                        dark:hover:bg-[#2B2825]

                        ${
                            collapsed
                                ? "justify-center p-2"
                                : "justify-between p-2.5"
                        }
                    `}
                >

                    {/* Profile */}

                    <div className="flex items-center gap-2.5">

                        <div
                            className="axel-sidebar-avatar
                                flex
                                h-8
                                w-8
                                shrink-0
                                items-center
                                justify-center
                                rounded-full
                                bg-[#0F766E]
                                text-xs
                                font-bold
                                text-white
                                shadow-xs
                                dark:bg-[#14B8A6]
                                dark:text-[#181716]
                            "
                        >
                            {initial}
                        </div>


                        {!collapsed && (
                            <div className="text-left min-w-0">

                                <p
                                    className="
                                        truncate
                                        text-xs
                                        font-semibold
                                        text-[#1C1917]
                                        dark:text-[#F5F3EF]
                                    "
                                >
                                    {userName}
                                </p>

                                <p
                                    className="
                                        truncate
                                        text-[11px]
                                        text-[#78716C]
                                        dark:text-[#9E9790]
                                    "
                                >
                                    Free Plan
                                </p>

                            </div>
                        )}

                    </div>


                    {/* Arrow */}

                    {!collapsed && (
                        <ChevronUp
                            size={16}
                            className="
                                text-[#78716C]
                                dark:text-[#9E9790]
                            "
                        />
                    )}

                </button>

            </div>


            {/* ================= PROFILE MODAL ================= */}

            {open && (
                <ProfileModal
                    onClose={() => setOpen(false)}
                    onLogout={onLogout}
                />
            )}

        </>
    );
};

export default ProfileMenu;
