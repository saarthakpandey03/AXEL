const getUser = () => {
    try {
        const storedUser = localStorage.getItem("user");

        if (!storedUser) {
            return null;
        }

        return JSON.parse(storedUser);

    } catch (error) {
        console.warn("Failed to load profile", error?.name || "unknown");
        return null;
    }
};


const AgentSection = () => {

    const user = getUser();

    const name =
        user?.name?.trim() ||
        user?.full_name?.trim() ||
        user?.username?.trim() ||
        "User";

    const email =
        user?.email?.trim() || "";

    const initial =
        name.charAt(0).toUpperCase();


    return (
        <div className="flex min-w-0 items-center gap-3">

            {/* Avatar */}

            <div
                className="
                    flex
                    h-10
                    w-10
                    shrink-0
                    items-center
                    justify-center
                    rounded-full
                    bg-[#0F766E]
                    text-sm
                    font-bold
                    text-white
                    shadow-xs
                    dark:bg-[#14B8A6]
                    dark:text-[#181716]
                "
            >
                {initial}
            </div>


            {/* User Information */}

            <div className="min-w-0">

                <h2
                    className="
                        truncate
                        text-sm
                        font-bold
                        text-[#1C1917] dark:text-[#F5F3EF]
                    "
                >
                    {name}
                </h2>


                <p
                    className="
                        truncate
                        text-xs
                        text-[#78716C] dark:text-[#9E9790]
                    "
                >
                    {email || "Free Plan"}
                </p>

            </div>

        </div>
    );
};


export default AgentSection;
