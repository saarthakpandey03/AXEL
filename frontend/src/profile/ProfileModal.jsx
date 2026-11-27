import { useState } from "react";

import {
    X,
    User,
    Settings,
    CircleHelp,
} from "lucide-react";

import AgentSection from "./AgentSection";
import BillingSection from "./BillingSection";
import LogoutButton from "./LogoutButton";
import MenuItem from "./MenuItem";
import SettingsPanel from "./SettingsPanel";
import PlanModal from "./PlanModal";
import Profile from "./Profile";
import Help from "./Help";

const ProfileModal = ({ onClose, onLogout, initialView = "profile" }) => {

    const [activeView, setActiveView] = useState(initialView);
    const [showPlans, setShowPlans] = useState(false);

    return (
        <>
            {/* ================= MAIN PROFILE MODAL ================= */}

            <div
                className="
                    fixed inset-0 z-[9999]
                    flex items-center justify-center
                    bg-[#1C1917]/35 p-2 sm:p-4
                    dark:bg-[#121110]/75
                "
                onClick={onClose}
            >

                <div
                    className="axel-profile-modal
                        relative flex
                        max-h-[calc(100dvh-16px)] sm:max-h-[calc(100dvh-32px)]
                        w-full max-w-xl
                        flex-col
                        overflow-hidden
                        rounded-2xl sm:rounded-3xl
                        border
                        border-[#E5E0D8]
                        bg-white
                        text-[#1C1917]
                        shadow-2xl
                        transition-colors
                        duration-200
                        dark:border-[#36322E]
                        dark:bg-[#242220]
                        dark:text-[#F5F3EF]
                    "
                    onClick={(e) => e.stopPropagation()}
                >

                    {/* ================= PROFILE DETAILS ================= */}

                    {activeView === "profileDetails" && (
                        <Profile
                            onBack={() =>
                                setActiveView("profile")
                            }
                        />
                    )}


                    {/* ================= SETTINGS ================= */}

                    {activeView === "settings" && (
                        <SettingsPanel
                            onBack={() =>
                                setActiveView("profile")
                            }
                        />
                    )}


                    {/* ================= HELP ================= */}

                    {activeView === "help" && (
                        <Help
                            onBack={() =>
                                setActiveView("profile")
                            }
                        />
                    )}


                    {/* ================= MAIN MENU ================= */}

                    {activeView === "profile" && (
                        <>

                            {/* Header */}

                            <div
                                className="
                                    flex shrink-0
                                    items-center justify-between
                                    border-b
                                    border-[#E5E0D8]
                                    bg-white
                                    px-5 py-4
                                    dark:border-[#36322E]
                                    dark:bg-[#242220]
                                "
                            >

                                <AgentSection />

                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Close dialog"
                                    className="
                                        rounded-xl p-1.5
                                        text-[#78716C]
                                        hover:bg-[#F3F1EC]
                                        hover:text-[#1C1917]
                                        dark:text-[#9E9790]
                                        dark:hover:bg-[#2B2825]
                                        dark:hover:text-[#F5F3EF]
                                    "
                                >
                                    <X size={18} />
                                </button>

                            </div>


                            {/* Content */}

                            <div
                                className="
                                    min-h-0 flex-1
                                    overflow-y-auto
                                    bg-white p-3
                                    dark:bg-[#242220]
                                "
                            >

                                {/* Billing */}

                                <BillingSection
                                    onUpgrade={() =>
                                        setShowPlans(true)
                                    }
                                />


                                {/* Profile */}

                                <MenuItem
                                    icon={User}
                                    title="Profile"
                                    description="Manage your profile"
                                    onClick={() =>
                                        setActiveView("profileDetails")
                                    }
                                />


                                {/* Settings */}

                                <MenuItem
                                    icon={Settings}
                                    title="Settings"
                                    description="Customize your workspace"
                                    onClick={() =>
                                        setActiveView("settings")
                                    }
                                />


                                {/* Help */}

                                <MenuItem
                                    icon={CircleHelp}
                                    title="Help"
                                    description="Get help with AXEL"
                                    onClick={() =>
                                        setActiveView("help")
                                    }
                                />


                                {/* Divider */}

                                <div
                                    className="
                                        my-2
                                        border-t
                                        border-[#E5E0D8]
                                        dark:border-[#36322E]
                                    "
                                />


                                {/* Logout */}

                                <LogoutButton
                                    onLogout={onLogout}
                                />

                            </div>

                        </>
                    )}

                </div>

            </div>


            {/* ================= PLAN MODAL ================= */}

            {showPlans && (
                <PlanModal
                    onClose={() =>
                        setShowPlans(false)
                    }
                />
            )}

        </>
    );
};

export default ProfileModal;
