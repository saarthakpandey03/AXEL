import { motion } from "framer-motion";
import ChatBubble from "./ChatBubble";
import {
  FileText,
  Globe,
  Folder,
  Image,
} from "lucide-react";
import {
  FaGithub,
  FaYoutube,
} from "react-icons/fa";

export default function LiveDemo() {

  const icons = [
    {
      icon: FileText,
      top: "12%",
      left: "5%",
    },
    {
      icon: FaGithub,
      top: "28%",
      left: "12%",
    },
    {
      icon: Globe,
      top: "68%",
      left: "8%",
    },
    {
      icon: Image,
      top: "18%",
      right: "8%",
    },
    {
      icon: FaYoutube,
      top: "52%",
      right: "6%",
    },
    {
      icon: Folder,
      top: "82%",
      right: "12%",
    },
  ];


  return (

    <section
      className="
        relative
        overflow-hidden
        bg-[#FAF9F6]
        py-24
        transition-colors
        duration-300

        dark:bg-[#181716]

        sm:py-28
        lg:py-32
      "
    >

      {/* =================================================
          FLOATING ICONS
      ================================================= */}

      {icons.map((item, index) => {

        const Icon = item.icon;

        return (

          <motion.div
            key={index}

            animate={{
              y: [0, -14, 0],
              rotate: [0, 6, -6, 0],
            }}

            transition={{
              duration: 5 + index,
              repeat: Infinity,
              ease: "easeInOut",
            }}

            style={{
              top: item.top,
              left: item.left,
              right: item.right,
            }}

            className="
              absolute
              hidden
              h-14
              w-14
              items-center
              justify-center
              rounded-2xl
              border
              border-[#E5E0D8]
              bg-white
              shadow-md
              transition-colors
              duration-300

              dark:border-[#36322E]
              dark:bg-[#242220]
              dark:shadow-[0_10px_30px_rgba(0,0,0,0.3)]

              lg:flex
            "
          >

            <Icon
              size={24}
              className="
                text-[#0F766E]
                dark:text-[#14B8A6]
              "
            />

          </motion.div>

        );

      })}


      {/* =================================================
          CONTENT
      ================================================= */}

      <div
        className="
          mx-auto
          max-w-7xl
          px-5

          sm:px-8
          lg:px-12
        "
      >

        <div className="text-center">

          {/* Badge */}

          <span
            className="
              inline-flex
              rounded-full
              border
              border-[#0F766E]/20
              bg-[#E6F2F0]
              px-4.5
              py-1.5
              text-xs
              font-semibold
              tracking-wider
              text-[#0F766E]

              dark:border-[#14B8A6]/25
              dark:bg-[#182C29]
              dark:text-[#14B8A6]
            "
          >
            LIVE DEMO
          </span>


          {/* Heading */}

          <h2
            className="
              mt-5
              text-3xl
              font-black
              tracking-tight
              text-[#1C1917]
              transition-colors
              duration-300

              dark:text-[#F5F3EF]

              sm:text-4xl
              lg:text-5xl
            "
          >
            See AXEL{" "}

            <span
              className="
                text-[#0F766E]
                dark:text-[#14B8A6]
              "
            >
              in Action
            </span>

          </h2>


          {/* Description */}

          <p
            className="
              mx-auto
              mt-4
              max-w-2xl
              text-base
              leading-7
              text-[#78716C]

              dark:text-[#9E9790]

              sm:text-lg
            "
          >
            Upload anything. Ask naturally. Watch AXEL
            retrieve, reason and answer with clarity.
          </p>


          {/* =================================================
              CHAT DEMO
          ================================================= */}

          <div className="mt-12 sm:mt-16">

            <motion.div
              initial={{
                opacity: 0,
                y: 30,
              }}

              whileInView={{
                opacity: 1,
                y: 0,
              }}

              viewport={{
                once: true,
              }}

              transition={{
                duration: 0.6,
              }}

              className="
                relative
                mx-auto
                max-w-4xl
              "
            >

              {/* Subtle Warm Teal Glow */}

              <div
                className="
                  pointer-events-none
                  absolute
                  -left-16
                  top-1/2
                  h-64
                  w-64
                  -translate-y-1/2
                  rounded-full
                  bg-[#0F766E]/8
                  blur-[100px]

                  dark:bg-[#14B8A6]/10
                "
              />

              <div
                className="
                  pointer-events-none
                  absolute
                  -right-16
                  top-1/2
                  h-64
                  w-64
                  -translate-y-1/2
                  rounded-full
                  bg-[#EAE6DF]/40
                  blur-[100px]

                  dark:bg-[#2B2825]/40
                "
              />


              {/* Chat UI */}

              <div className="relative z-10">

                <ChatBubble />

              </div>

            </motion.div>

          </div>

        </div>

      </div>


      {/* =================================================
          BOTTOM FADE
      ================================================= */}

      <div
        className="
          pointer-events-none
          absolute
          bottom-0
          left-0
          h-28
          w-full
          bg-gradient-to-t
          from-[#FAF9F6]
          to-transparent

          dark:from-[#181716]
        "
      />

    </section>

  );
}
