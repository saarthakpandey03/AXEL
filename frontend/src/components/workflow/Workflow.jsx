import { useRef, useState } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
} from "framer-motion";

import WorkflowCard from "./WorkFlowCard.jsx";
import { workflow } from "./WorkflowData.jsx";

const STEP_HEIGHT = 192;

export default function Workflow() {

  const sectionRef = useRef(null);

  const [activeIndex, setActiveIndex] = useState(0);

  const {
    scrollYProgress,
  } = useScroll({
    target: sectionRef,
    offset: ["start center", "end center"],
  });

  const progressHeight = useTransform(
    scrollYProgress,
    [0, 1],
    [0, STEP_HEIGHT * (workflow.length - 1)]
  );

  useMotionValueEvent(
    scrollYProgress,
    "change",
    (latest) => {

      const total = workflow.length;

      const current = Math.min(
        total - 1,
        Math.floor(latest * total)
      );

      setActiveIndex(current);
    }
  );


  return (

    <section
      id="workflow"
      ref={sectionRef}
      className="
        relative
        bg-[#FAF9F6]
        py-24
        text-[#1C1917]
        transition-colors
        duration-300

        dark:bg-[#181716]
        dark:text-[#F5F3EF]

        sm:py-28
        lg:py-32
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
              items-center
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
              transition-colors
              duration-300

              dark:border-[#14B8A6]/25
              dark:bg-[#182C29]
              dark:text-[#14B8A6]
            "
          >
            HOW AXEL WORKS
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
            From Upload{" "}

            <span
              className="
                text-[#0F766E]
                dark:text-[#14B8A6]
              "
            >
              to Answer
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
            AXEL processes every source through an editorial, grounded
            pipeline before crafting clear answers.
          </p>

        </div>


        {/* =================================================
            WORKFLOW
        ================================================= */}

        <div
          className="
            mt-14
            grid
            gap-12

            lg:mt-20
            lg:grid-cols-2
            lg:gap-16
          "
        >

          {/* =================================================
              VISUAL PANEL
          ================================================= */}

          <div
            className="
              sticky
              top-28
              hidden
              h-[460px]
              items-center
              justify-center
              overflow-hidden
              rounded-[32px]
              border
              border-[#E5E0D8]
              bg-[#F3F1EC]
              shadow-sm
              transition-all
              duration-300

              dark:border-[#36322E]
              dark:bg-[#242220]

              lg:flex
            "
          >

            {/* Subtle background glow */}

            <div
              className="
                pointer-events-none
                absolute
                h-60
                w-60
                rounded-full
                bg-[#0F766E]/10
                blur-[90px]

                dark:bg-[#14B8A6]/10
              "
            />


            {/* Active Emoji */}

            <motion.div
              animate={{
                scale: 1 + activeIndex * 0.02,
                rotate: activeIndex * 3,
              }}
              transition={{
                duration: 0.4,
              }}
              className="
                relative
                z-10
                text-[100px]
                drop-shadow-sm

                sm:text-[120px]
                lg:text-[130px]
              "
            >
              {workflow[activeIndex].emoji}
            </motion.div>

          </div>


          {/* =================================================
              STEPS
          ================================================= */}

          <div className="relative">

            {/* Background line */}

            <div
              className="
                absolute
                left-[22px]
                top-0
                h-full
                w-[3px]
                rounded-full
                bg-[#E5E0D8]

                dark:bg-[#36322E]
              "
            />


            {/* Progress line */}

            <motion.div
              style={{
                height: progressHeight,
              }}
              className="
                absolute
                left-[22px]
                top-0
                w-[3px]
                rounded-full
                bg-[#0F766E]

                dark:bg-[#14B8A6]
              "
            />


            {/* Workflow Cards */}

            <div className="space-y-10">

              {workflow.map(
                (step, index) => (

                  <WorkflowCard
                    key={step.id}
                    step={step}
                    index={index}
                    activeIndex={activeIndex}
                  />

                )
              )}

            </div>

          </div>

        </div>

      </div>

    </section>
  );
}
