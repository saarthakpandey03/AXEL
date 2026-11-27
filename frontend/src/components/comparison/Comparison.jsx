import { motion } from "framer-motion";
import { CheckCircle2, XCircle } from "lucide-react";

const oldAI = [
  "Single document only",
  "No long-term memory",
  "Limited context window",
  "Hallucinated answers",
  "No GitHub understanding",
  "No agent workflow",
];

const axel = [
  "Multi-source reasoning",
  "Long-term memory",
  "AI Agent workflow",
  "RAG-powered answers",
  "GitHub + PDF support",
  "Images + Websites + YouTube",
];

function ComparisonCard({
  title,
  items,
  positive,
}) {

  const Icon = positive
    ? CheckCircle2
    : XCircle;

  return (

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
        duration: 0.5,
      }}
      className={`
        group
        relative
        overflow-hidden
        rounded-[28px]
        border
        p-7
        transition-all
        duration-300

        sm:p-9

        ${
          positive
            ? `
              border-[#0F766E]/30
              bg-white
              shadow-sm

              dark:border-[#14B8A6]/35
              dark:bg-[#242220]
            `
            : `
              border-[#E5E0D8]
              bg-[#FAF9F6]

              dark:border-[#36322E]
              dark:bg-[#1E1C1A]
            `
        }
      `}
    >

      {/* =================================================
          TITLE
      ================================================= */}

      <div className="flex items-center justify-between">

        <h3
          className="
            text-2xl
            font-bold
            tracking-tight
            text-[#1C1917]
            transition-colors
            duration-300

            dark:text-[#F5F3EF]
          "
        >
          {title}
        </h3>

        {positive && (
          <span
            className="
              rounded-full
              border
              border-[#0F766E]/20
              bg-[#E6F2F0]
              px-3
              py-1
              text-xs
              font-semibold
              text-[#0F766E]

              dark:border-[#14B8A6]/30
              dark:bg-[#182C29]
              dark:text-[#14B8A6]
            "
          >
            Recommended
          </span>
        )}

      </div>


      {/* =================================================
          ITEMS
      ================================================= */}

      <div className="relative mt-7 space-y-4 sm:mt-8">

        {items.map((item, index) => (

          <motion.div
            key={index}
            initial={{
              opacity: 0,
              x: 14,
            }}
            whileInView={{
              opacity: 1,
              x: 0,
            }}
            viewport={{
              once: true,
            }}
            transition={{
              delay: index * 0.06,
            }}
            className="
              flex
              items-start
              gap-3
            "
          >

            <Icon
              size={20}
              className={`
                mt-0.5
                shrink-0

                ${
                  positive
                    ? `
                      text-[#0F766E]
                      dark:text-[#14B8A6]
                    `
                    : `
                      text-[#78716C]
                      dark:text-[#9E9790]
                    `
                }
              `}
            />

            <p
              className={`
                text-base
                leading-relaxed

                ${
                  positive
                    ? `
                      font-medium
                      text-[#1C1917]
                      dark:text-[#F5F3EF]
                    `
                    : `
                      text-[#78716C]
                      dark:text-[#9E9790]
                    `
                }
              `}
            >
              {item}
            </p>

          </motion.div>

        ))}

      </div>

    </motion.div>
  );
}


export default function Comparison() {

  return (

    <section
      className="
        bg-[#F3F1EC]
        py-24
        transition-colors
        duration-300

        dark:bg-[#211F1D]

        sm:py-28
      "
    >

      <div
        className="
          mx-auto
          max-w-7xl
          px-5

          sm:px-8
          lg:px-12
        "
      >

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="text-center">

          <span
            className="
              inline-flex
              rounded-full
              border
              border-[#0F766E]/20
              bg-[#E6F2F0]
              px-4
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
            WHY AXEL
          </span>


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
            Built for{" "}

            <span
              className="
                text-[#0F766E]
                dark:text-[#14B8A6]
              "
            >
              Understanding
            </span>

          </h2>


          <p
            className="
              mx-auto
              mt-4
              max-w-2xl
              text-base
              leading-relaxed
              text-[#78716C]

              dark:text-[#9E9790]

              sm:text-lg
            "
          >
            AXEL doesn't just answer questions. It understands
            your context, reasons across disparate sources and
            provides verifiable grounded responses.
          </p>

        </div>


        {/* =================================================
            COMPARISON CARDS
        ================================================= */}

        <div
          className="
            mt-12
            grid
            gap-6

            sm:mt-16
            sm:gap-8

            lg:grid-cols-2
          "
        >

          <ComparisonCard
            title="Traditional AI"
            items={oldAI}
            positive={false}
          />

          <ComparisonCard
            title="AXEL AI"
            items={axel}
            positive
          />

        </div>

      </div>

    </section>
  );
}
