const SettingRow = ({
    title,
    description,
    children,
}) => {

    return (
        <div className="axel-setting-row
            flex items-center justify-between
            gap-4 rounded-2xl px-4 py-3.5
            transition-colors duration-150 hover:bg-[#EAE6DF]/60
            dark:hover:bg-[#2B2825]
        ">

            <div className="min-w-0">

                <p className="font-medium text-[#1C1917] dark:text-[#F5F3EF]">
                    {title}
                </p>

                {description && (
                    <p className="mt-1 text-sm text-[#78716C] dark:text-[#9E9790]">
                        {description}
                    </p>
                )}

            </div>

            <div className="shrink-0">
                {children}
            </div>

        </div>
    );
};

export default SettingRow;
