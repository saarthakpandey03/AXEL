import {
    X,
    Check,
    Sparkles,
} from "lucide-react";

const plans = [
    {
        name: "Free",
        price: "₹0",
        description: "For trying AXEL",
        features: [
            "Basic AI Chat",
            "Limited conversations",
            "PDF support",
        ],
    },
    {
        name: "Pro",
        price: "₹499",
        description: "For serious AI workspace usage",
        features: [
            "Unlimited AI Chat",
            "PDF & Website analysis",
            "YouTube Assistant",
            "GitHub analysis",
            "Long-term memory",
        ],
        popular: true,
    },
];

const PlanModal = ({ onClose }) => {

    return (
        <div
            className="
                fixed inset-0 z-[10000]
                flex items-center justify-center
                bg-[#1C1917]/40
                p-4
                backdrop-blur-xs
                dark:bg-[#121110]/75
            "
            onClick={onClose}
        >

            <div
                className="
                    relative
                    w-full max-w-2xl
                    max-h-[90dvh]
                    overflow-y-auto
                    rounded-3xl
                    border
                    border-[#E5E0D8]
                    bg-[#FAF9F6]
                    p-6
                    text-[#1C1917]
                    shadow-2xl
                    dark:border-[#36322E]
                    dark:bg-[#181716]
                    dark:text-[#F5F3EF]
                "
                onClick={(e) => e.stopPropagation()}
            >

                {/* Close */}

                <button
                    type="button"
                    onClick={onClose}
                    className="
                        absolute right-4 top-4
                        rounded-xl p-2
                        text-[#78716C]
                        hover:bg-[#EAE6DF]
                        hover:text-[#1C1917]
                        dark:text-[#9E9790]
                        dark:hover:bg-[#2B2825]
                        dark:hover:text-[#F5F3EF]
                        transition-colors
                        cursor-pointer
                    "
                >
                    <X size={20} />
                </button>


                {/* Heading */}

                <div className="mb-8 text-center">

                    <div
                        className="
                            mx-auto mb-4
                            flex h-12 w-12
                            items-center justify-center
                            rounded-2xl
                            bg-[#E6F2F0]
                            text-[#0F766E]
                            dark:bg-[#182C29]
                            dark:text-[#14B8A6]
                        "
                    >
                        <Sparkles size={24} />
                    </div>

                    <h2 className="text-3xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F3EF]">
                        Choose your AXEL plan
                    </h2>

                    <p className="mt-2 text-sm text-[#78716C] dark:text-[#9E9790]">
                        Upgrade your workspace when you need more.
                    </p>

                </div>


                {/* Plans */}

                <div className="grid gap-5 sm:grid-cols-2">

                    {plans.map((plan) => (

                        <div
                            key={plan.name}
                            className={`
                                relative
                                rounded-2xl
                                border
                                p-6
                                transition-all
                                ${
                                    plan.popular
                                        ? "border-[#0F766E] bg-[#E6F2F0]/40 shadow-xs dark:border-[#14B8A6] dark:bg-[#182C29]/40"
                                        : "border-[#E5E0D8] bg-white dark:border-[#36322E] dark:bg-[#211F1D]"
                                }
                            `}
                        >

                            {plan.popular && (
                                <span
                                    className="
                                        absolute right-4 top-4
                                        rounded-full
                                        bg-[#0F766E]
                                        px-3 py-1
                                        text-xs font-semibold
                                        text-white
                                        dark:bg-[#14B8A6]
                                        dark:text-[#181716]
                                    "
                                >
                                    Popular
                                </span>
                            )}


                            <h3 className="text-xl font-bold text-[#1C1917] dark:text-[#F5F3EF]">
                                {plan.name}
                            </h3>

                            <p className="mt-2 text-sm text-[#78716C] dark:text-[#9E9790]">
                                {plan.description}
                            </p>

                            <div className="mt-5">

                                <span className="text-4xl font-bold text-[#1C1917] dark:text-[#F5F3EF]">
                                    {plan.price}
                                </span>

                                {plan.name === "Pro" && (
                                    <span className="text-sm text-[#78716C] dark:text-[#9E9790]">
                                        /month
                                    </span>
                                )}

                            </div>


                            {/* Features */}

                            <div className="mt-6 space-y-3">

                                {plan.features.map((feature) => (

                                    <div
                                        key={feature}
                                        className="flex items-center gap-2"
                                    >

                                        <Check
                                            size={17}
                                            className="shrink-0 text-[#0F766E] dark:text-[#14B8A6]"
                                        />

                                        <span className="text-sm text-[#78716C] dark:text-[#9E9790]">
                                            {feature}
                                        </span>

                                    </div>

                                ))}

                            </div>


                            <button
                                type="button"
                                className={`
                                    mt-7
                                    w-full
                                    rounded-xl
                                    px-4 py-3
                                    text-sm font-semibold
                                    transition-colors
                                    cursor-pointer
                                    ${
                                        plan.popular
                                            ? "bg-[#0F766E] text-white hover:bg-[#0D655E] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#0D9488]"
                                            : "border border-[#E5E0D8] text-[#1C1917] hover:bg-[#EAE6DF] dark:border-[#36322E] dark:text-[#F5F3EF] dark:hover:bg-[#2B2825]"
                                    }
                                `}
                            >
                                {plan.name === "Free"
                                    ? "Current Plan"
                                    : "Upgrade to Pro"}
                            </button>

                        </div>

                    ))}

                </div>

            </div>

        </div>
    );
};

export default PlanModal;