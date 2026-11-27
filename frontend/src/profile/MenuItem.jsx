const MenuItem = ({
    icon: Icon,
    title,
    description,
    onClick,
}) => {

    return (
        <button
            onClick={onClick}
            className="
                flex w-full items-center gap-3.5
                rounded-xl px-3.5 py-3
                text-left
                text-[#1C1917]
                transition-colors
                duration-150
                hover:bg-[#F3F1EC]
                dark:text-[#F5F3EF]
                dark:hover:bg-[#2B2825]
            "
        >

            <div className="
                flex h-9 w-9 shrink-0
                items-center justify-center
                rounded-xl
                bg-[#F3F1EC]
                text-[#0F766E]
                dark:bg-[#1E1C1A]
                dark:text-[#14B8A6]
            ">

                <Icon
                    size={18}
                />

            </div>

            <div className="min-w-0">

                <p className="text-sm font-semibold">
                    {title}
                </p>

                <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#9E9790]">
                    {description}
                </p>

            </div>

        </button>
    );
};

export default MenuItem;
