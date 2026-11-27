const TypingIndicator = () => {

    return (

        <div className="mb-6 flex gap-3">

            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-xs font-bold text-white dark:bg-[#14B8A6] dark:text-[#181716]">
                A
            </div>

            <div>

                <p className="mb-1 text-xs font-semibold text-[#1C1917] dark:text-[#F5F3EF]">
                    AXEL
                </p>

                <div className="flex items-center gap-1.5 py-1">

                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F766E] dark:bg-[#14B8A6]" />

                    <span
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F766E] dark:bg-[#14B8A6]"
                        style={{ animationDelay: "0.15s" }}
                    />

                    <span
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F766E] dark:bg-[#14B8A6]"
                        style={{ animationDelay: "0.3s" }}
                    />

                </div>

            </div>

        </div>
    );
};

export default TypingIndicator;
