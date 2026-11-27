import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const CTA = () => {
  const navigate = useNavigate();

  const handleStartChat = () => {
    const token = localStorage.getItem("token");

    if (token) {
      navigate("/workspace");
    } else {
      navigate("/signin");
    }
  };

  return (
    <section className="axel-cta-surface relative overflow-hidden bg-[#F3F1EC] py-28 text-[#1C1917] transition-colors dark:bg-[#211F1D] dark:text-[#F5F3EF] sm:py-32">
      <div className="relative mx-auto max-w-5xl px-6 text-center sm:px-8">
        <motion.span
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="inline-flex rounded-full border border-[#0F766E]/20 bg-[#E6F2F0] px-4 py-1.5 text-xs font-semibold tracking-wider text-[#0F766E] dark:border-[#14B8A6]/25 dark:bg-[#182C29] dark:text-[#14B8A6]"
        >
          READY TO WORK CALMLY?
        </motion.span>

        <motion.h2
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          viewport={{ once: true }}
          className="mt-6 text-4xl font-black leading-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl lg:text-6xl"
        >
          Start chatting
          <br />
          with your workspace today.
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          viewport={{ once: true }}
          className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#78716C] dark:text-[#9E9790] sm:text-lg"
        >
          Upload PDFs, codebases, websites, YouTube videos and folders. Let AXEL bring clarity to your entire knowledge base.
        </motion.p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleStartChat}
            className="group flex items-center gap-2.5 rounded-full bg-[#0F766E] px-8 py-3.5 text-base font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]"
          >
            Start Chat
            <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" />
          </motion.button>

          <motion.a
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-full border border-[#E5E0D8] bg-white px-8 py-3.5 text-base font-semibold text-[#1C1917] shadow-sm transition-all duration-200 hover:bg-[#EAE6DF] dark:border-[#36322E] dark:bg-[#242220] dark:text-[#F5F3EF] dark:hover:bg-[#2B2825]"
          >
            <FaGithub size={18} />
            GitHub
          </motion.a>
        </div>

        <div className="mt-16 grid grid-cols-2 gap-6 border-t border-[#E5E0D8] pt-12 dark:border-[#36322E] md:grid-cols-4">
          {[
            ["10+", "Supported Sources"],
            ["AI", "Agent Powered"],
            ["24/7", "Available"],
            ["Fast", "Grounded Answers"],
          ].map(([value, label]) => (
            <div key={label} className="text-center">
              <h3 className="text-3xl font-black text-[#1C1917] dark:text-[#F5F3EF] sm:text-4xl">{value}</h3>
              <p className="mt-1.5 text-xs font-medium uppercase tracking-wider text-[#78716C] dark:text-[#9E9790]">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CTA;
