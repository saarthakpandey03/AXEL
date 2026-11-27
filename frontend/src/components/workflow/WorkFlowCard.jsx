import { motion } from "framer-motion";
import { Check } from "lucide-react";

const WorkflowCard = ({ step, index, activeIndex }) => {
  const completed = index < activeIndex;
  const active = index === activeIndex;

  return (
    <div className="relative flex gap-6 sm:gap-8">
      <div className="relative flex flex-col items-center">
        <motion.div
          animate={{
            scale: active ? 1.15 : 1,
          }}
          transition={{ duration: 0.3 }}
          className={`relative z-20 flex h-11 w-11 items-center justify-center rounded-full border-2 transition-colors duration-200 ${
            completed || active
              ? "border-[#0F766E] bg-[#0F766E] text-white dark:border-[#14B8A6] dark:bg-[#14B8A6] dark:text-[#181716]"
              : "border-[#E5E0D8] bg-white text-[#78716C] dark:border-[#36322E] dark:bg-[#242220] dark:text-[#9E9790]"
          }`}
        >
          {completed ? (
            <Check size={18} strokeWidth={2.5} />
          ) : (
            <span className="text-sm font-bold">{step.id}</span>
          )}
        </motion.div>
        {index !== 6 && <div className="h-32 w-[2px] bg-[#E5E0D8] dark:bg-[#36322E]" />}
      </div>

      <motion.div
        animate={{ opacity: active ? 1 : 0.7, y: active ? 0 : 12, scale: active ? 1 : 0.99 }}
        transition={{ duration: 0.3 }}
        className="group relative flex-1 rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-sm transition-all duration-300 dark:border-[#36322E] dark:bg-[#242220] sm:p-7"
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-[#F3F1EC] text-2xl dark:bg-[#2B2825]">{step.emoji}</div>
        <h3 className="text-xl font-bold text-[#1C1917] dark:text-[#F5F3EF]">{step.title}</h3>
        <p className="mt-2.5 text-sm leading-relaxed text-[#78716C] dark:text-[#9E9790]">{step.desc}</p>
        {active && (
          <div className="mt-5 inline-flex w-fit items-center rounded-full border border-[#0F766E]/20 bg-[#E6F2F0] px-3.5 py-1 text-xs font-semibold text-[#0F766E] dark:border-[#14B8A6]/30 dark:bg-[#182C29] dark:text-[#14B8A6]">
            Current Step
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default WorkflowCard;
