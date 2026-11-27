import { Crown, ArrowUpRight } from "lucide-react";

const BillingSection = ({ onUpgrade }) => {

    return (
        <button
            type="button"
            onClick={onUpgrade}
            className="
                group
                mb-3
                flex
                w-full
                items-center
                justify-between
                rounded-2xl
                border
                border-[#0F766E]/20
                bg-[#E6F2F0]
                p-3.5
                text-left
                transition-all
                duration-150
                hover:border-[#0F766E]/40

                dark:border-[#14B8A6]/25
                dark:bg-[#182C29]
                dark:hover:border-[#14B8A6]/45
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
                        bg-[#0F766E]/10
                        text-[#0F766E]
                        dark:bg-[#14B8A6]/15
                        dark:text-[#14B8A6]
                    "
                >
                    <Crown
                        size={18}
                    />
                </div>

                <div>

                    <p className="
                        text-sm
                        font-semibold
                        text-[#1C1917]
                        dark:text-[#F5F3EF]
                    ">
                        Free Plan
                    </p>

                    <p className="
                        text-xs
                        text-[#78716C]
                        dark:text-[#9E9790]
                    ">
                        Upgrade your AXEL experience
                    </p>

                </div>

            </div>

            <ArrowUpRight
                size={16}
                className="
                    text-[#0F766E]
                    transition-transform
                    duration-150
                    group-hover:translate-x-0.5
                    group-hover:-translate-y-0.5
                    dark:text-[#14B8A6]
                "
            />

        </button>
    );
};

export default BillingSection;
