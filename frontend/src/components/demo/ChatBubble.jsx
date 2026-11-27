import { motion } from "framer-motion";
import {
  Bot,
  User,
  CheckCircle2,
} from "lucide-react";

const steps = [
  "Reading Repository",
  "Extracting Files",
  "Creating Embeddings",
  "Searching ChromaDB",
  "AI Agent Thinking",
  "Generating Response",
];

const ChatBubble = () => {
  return (
    <div
      className="
        relative
        overflow-hidden
        rounded-[32px]
        border
        border-[#E5E0D8]
        bg-white
        text-[#1C1917]
        shadow-[0_16px_50px_rgba(28,25,23,0.06)]
        transition-colors
        duration-300

        dark:border-[#36322E]
        dark:bg-[#242220]
        dark:text-[#F5F3EF]
        dark:shadow-[0_20px_60px_rgba(0,0,0,0.35)]
      "
    >

      {/* =================================================
          HEADER
      ================================================= */}

      <div
        className="
          border-b
          border-[#E5E0D8]
          px-6
          py-5
          transition-colors
          duration-300

          dark:border-[#36322E]

          sm:px-8
          sm:py-6
        "
      >

        <h3
          className="
            text-xl
            font-bold
            tracking-tight
            text-[#1C1917]

            dark:text-[#F5F3EF]

            sm:text-2xl
          "
        >
          Live Demo
        </h3>

        <p
          className="
            mt-1.5
            text-sm
            text-[#78716C]

            dark:text-[#9E9790]

            sm:text-base
          "
        >
          See how AXEL reasons before answering.
        </p>

      </div>


      {/* =================================================
          CONTENT
      ================================================= */}

      <div
        className="
          space-y-6
          p-6

          sm:space-y-7
          sm:p-8
        "
      >

        {/* =================================================
            USER MESSAGE
            Fixed: in light mode Warm Sand (#EAE6DF) with Soft Charcoal text,
                   in dark mode warm dark (#2E2B27) with light text.
        ================================================= */}

        <div className="flex justify-end">

          <div
            className="
              max-w-lg
              rounded-[22px]
              rounded-tr-md
              border
              border-[#DFD9CE]
              bg-[#EAE6DF]
              px-5
              py-4
              text-[#1C1917]
              shadow-sm
              transition-colors
              duration-300

              dark:border-[#423D37]
              dark:bg-[#2E2B27]
              dark:text-[#F5F3EF]

              sm:px-6
              sm:py-4.5
            "
          >

            <div className="mb-2.5 flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#9E9790]">

              <User size={15} className="text-[#0F766E] dark:text-[#14B8A6]" />

              <span>
                You
              </span>

            </div>

            <p className="text-sm font-medium leading-relaxed sm:text-base text-[#1C1917] dark:text-[#F5F3EF]">
              Summarize this GitHub repository.
            </p>

          </div>

        </div>


        {/* =================================================
            AXEL RESPONSE
        ================================================= */}

        <div className="flex justify-start">

          <motion.div
            initial={{
              opacity: 0,
              y: 20,
            }}

            whileInView={{
              opacity: 1,
              y: 0,
            }}

            viewport={{
              once: true,
            }}

            transition={{
              duration: 0.5,
            }}

            className="
              w-full
              max-w-xl
              rounded-[26px]
              border
              border-[#E5E0D8]
              bg-[#F3F1EC]
              p-5
              transition-colors
              duration-300

              dark:border-[#36322E]
              dark:bg-[#1E1C1A]

              sm:p-6
            "
          >

            {/* =================================================
                AXEL HEADER
            ================================================= */}

            <div className="mb-5 flex items-center gap-3">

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
                  text-white
                  shadow-sm

                  dark:bg-[#14B8A6]
                  dark:text-[#181716]
                "
              >
                <Bot size={18} />
              </div>

              <div>

                <h4
                  className="
                    font-bold
                    text-[#1C1917]

                    dark:text-[#F5F3EF]
                  "
                >
                  AXEL
                </h4>

                <p
                  className="
                    text-xs
                    font-medium
                    text-[#78716C]

                    dark:text-[#9E9790]
                  "
                >
                  AI Workspace
                </p>

              </div>

            </div>


            {/* =================================================
                PROCESSING STEPS
            ================================================= */}

            <div className="space-y-3">

              {steps.map((step, index) => (

                <motion.div
                  key={step}

                  initial={{
                    opacity: 0,
                    x: -16,
                  }}

                  whileInView={{
                    opacity: 1,
                    x: 0,
                  }}

                  viewport={{
                    once: true,
                  }}

                  transition={{
                    delay: index * 0.18,
                  }}

                  className="
                    flex
                    items-center
                    gap-3
                  "
                >

                  <CheckCircle2
                    size={17}
                    className="
                      shrink-0
                      text-[#0F766E]
                      dark:text-[#14B8A6]
                    "
                  />

                  <span
                    className="
                      text-sm
                      text-[#44403C]

                      dark:text-[#D4CECA]

                      sm:text-base
                    "
                  >
                    {step}...
                  </span>

                </motion.div>

              ))}


              {/* =================================================
                  THINKING
              ================================================= */}

              <motion.div
                initial={{
                  opacity: 0,
                }}

                whileInView={{
                  opacity: 1,
                }}

                transition={{
                  delay: 1.3,
                }}

                className="
                  flex
                  items-center
                  gap-2
                  py-2
                "
              >

                <div
                  className="
                    h-2
                    w-2
                    animate-bounce
                    rounded-full
                    bg-[#0F766E]
                    dark:bg-[#14B8A6]
                  "
                />

                <div
                  className="
                    h-2
                    w-2
                    animate-bounce
                    rounded-full
                    bg-[#0F766E]
                    dark:bg-[#14B8A6]
                  "
                  style={{
                    animationDelay: ".15s",
                  }}
                />

                <div
                  className="
                    h-2
                    w-2
                    animate-bounce
                    rounded-full
                    bg-[#0F766E]
                    dark:bg-[#14B8A6]
                  "
                  style={{
                    animationDelay: ".3s",
                  }}
                />

                <span
                  className="
                    ml-2
                    text-xs
                    font-medium
                    text-[#78716C]

                    dark:text-[#9E9790]
                  "
                >
                  Thinking...
                </span>

              </motion.div>


              {/* =================================================
                  FINAL ANSWER
              ================================================= */}

              <motion.div
                initial={{
                  opacity: 0,
                  y: 16,
                }}

                whileInView={{
                  opacity: 1,
                  y: 0,
                }}

                transition={{
                  delay: 1.6,
                  duration: 0.5,
                }}

                className="
                  mt-5
                  rounded-2xl
                  border
                  border-[#0F766E]/20
                  bg-[#E6F2F0]
                  p-4.5
                  transition-colors
                  duration-300

                  dark:border-[#14B8A6]/25
                  dark:bg-[#162825]

                  sm:p-5
                "
              >

                <p
                  className="
                    text-sm
                    leading-relaxed
                    text-[#1C1917]

                    dark:text-[#F5F3EF]

                    sm:text-[15px]
                    sm:leading-7
                  "
                >
                  This repository is a full-stack MERN application using JWT authentication,
                  protected routes, MongoDB as the database and Express APIs. It follows a modular
                  architecture with reusable React components and demonstrates clean state management and
                  scalable project structure.
                </p>

              </motion.div>

            </div>

          </motion.div>

        </div>

      </div>

    </div>
  );
};

export default ChatBubble;
