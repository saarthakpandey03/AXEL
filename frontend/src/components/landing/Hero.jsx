import ParticleBlob from "./ParticleBlob";
import { useNavigate } from "react-router-dom";

const Hero = () => {

    const navigate = useNavigate();

    const handleStartChat = () => {

        const token =
            localStorage.getItem("token");

        if (token) {
            navigate("/workspace");
        } else {
            navigate("/signin");
        }

    };

    return (

        <section
            className="
                axel-landing-hero
                w-full
                pt-24
                pb-12
                bg-[#FAF9F6]
                text-[#1C1917]
                transition-colors
                duration-300
                dark:bg-[#181716]
                dark:text-[#F5F3EF]
                sm:pt-28
                lg:pt-32
            "
        >

            <div
                className="
                    mx-auto
                    max-w-7xl
                    px-5
                    py-6
                    sm:px-8
                    lg:px-12
                    lg:py-8
                "
            >

                <div
                    className="
                        grid min-w-0 grid-cols-1
                        items-center
                        gap-10
                        lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]
                        lg:gap-14
                    "
                >

                    {/* ================= LEFT ================= */}

                    <div className="min-w-0">

                        <p
                            className="
                                mb-4
                                text-xs
                                font-semibold
                                uppercase
                                tracking-[4px]
                                text-[#78716C]
                                dark:text-[#9E9790]
                                sm:text-xs
                                sm:tracking-[5px]
                            "
                        >
                            YOUR SECOND BRAIN
                        </p>


                        <h1
                            className="
                                text-4xl
                                font-black
                                leading-[1.08]
                                tracking-tight
                                text-[#1C1917]
                                dark:text-[#F5F3EF]
                                sm:text-6xl
                                lg:text-7xl
                            "
                        >

                            Understand
                            <br />

                            Everything.
                            <br />

                            <span
                                className="
                                    text-[#0F766E]
                                    dark:text-[#14B8A6]
                                "
                            >
                                Ask Anything.
                            </span>

                        </h1>


                        <p
                            className="
                                mt-6
                                max-w-xl
                                text-base
                                leading-relaxed
                                text-[#78716C]
                                dark:text-[#9E9790]
                                sm:mt-7
                                sm:text-lg
                                sm:leading-8
                            "
                        >
                            AXEL is your minimal AI workspace for understanding
                            documents, websites, GitHub repositories,
                            images, YouTube videos, folders and more —
                            all in one calm, intelligent conversation.
                        </p>


                        {/* ================= BUTTONS ================= */}

                        <div
                            className="
                                mt-8
                                flex
                                flex-wrap
                                items-center
                                gap-4
                                sm:mt-9
                                sm:gap-4
                            "
                        >

                            {/* Start Chat */}

                            <button
                                type="button"
                                onClick={handleStartChat}
                                className="axel-primary-button
                                    rounded-full
                                    bg-[#0F766E]
                                    px-7
                                    py-3.5
                                    text-sm
                                    font-semibold
                                    text-white
                                    shadow-sm
                                    transition-all
                                    duration-200
                                    hover:bg-[#0D645D]
                                    dark:bg-[#14B8A6]
                                    dark:text-[#181716]
                                    dark:hover:bg-[#2DD4BF]
                                    sm:px-8
                                    sm:py-3.5
                                "
                            >
                                Start Chat
                            </button>


                            {/* Documentation */}

                            <a
                                href="#features"
                                className="
                                    inline-flex
                                    items-center
                                    rounded-full
                                    border
                                    border-[#E5E0D8]
                                    bg-[#F3F1EC]
                                    px-7
                                    py-3.5
                                    text-sm
                                    font-semibold
                                    text-[#1C1917]
                                    transition-all
                                    duration-200
                                    hover:border-[#0F766E]
                                    hover:text-[#0F766E]
                                    dark:border-[#36322E]
                                    dark:bg-[#242220]
                                    dark:text-[#F5F3EF]
                                    dark:hover:border-[#14B8A6]
                                    dark:hover:text-[#14B8A6]
                                    sm:px-8
                                    sm:py-3.5
                                "
                            >
                                How It Works
                            </a>

                        </div>

                    </div>


                    {/* ================= RIGHT ================= */}

                    <div
                        className="
                            flex min-w-0 max-w-full overflow-hidden
                            h-[380px]
                            w-full
                            items-center
                            justify-center
                            sm:h-[500px]
                            lg:h-[620px]
                        "
                    >
                        <ParticleBlob />
                    </div>

                </div>

            </div>

        </section>
    );
};

export default Hero;
