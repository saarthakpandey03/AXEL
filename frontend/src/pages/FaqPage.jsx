import { useState } from "react";
import { ChevronDown, CircleHelp } from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../components/layout/PageShell";

const faqs = [
  {
    question: "What is AXEL?",
    answer:
      "AXEL is an AI workspace that lets you interact with PDFs, websites, GitHub repositories, YouTube videos, images, folders, and voice input using one unified conversation.",
  },
  {
    question: "Can AXEL understand PDF files?",
    answer:
      "Yes. Upload a PDF and ask questions about its content. AXEL extracts text, indexes it into vector storage, and provides context-aware answers.",
  },
  {
    question: "Can I analyze a website?",
    answer:
      "Yes. AXEL can ingest supported websites and documentation pages and help you summarize or query their content.",
  },
  {
    question: "Can AXEL analyze GitHub repositories?",
    answer:
      "Yes. AXEL can fetch repository contents and help explain code, project structure, and implementation details.",
  },
  {
    question: "Can I chat with YouTube videos?",
    answer:
      "Yes. AXEL uses available video transcripts to answer questions and summarize YouTube content.",
  },
  {
    question: "Does AXEL support voice input?",
    answer:
      "Yes. You can record audio directly in the workspace chat bar and transcribe it before sending your prompt.",
  },
  {
    question: "Does AXEL remember my conversations?",
    answer:
      "AXEL maintains session conversation context and, when chat history saving is enabled in Settings, preserves your chat history locally in your browser.",
  },
  {
    question: "Can AXEL make mistakes?",
    answer:
      "Yes. Like all AI systems, generated answers may occasionally be inaccurate or incomplete. Always verify critical information against your original source.",
  },
];

export default function FaqPage() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <PageShell title="Help & FAQs">
      <section className="border-b border-[#E5E0D8] py-16 dark:border-[#36322E] sm:py-24">
        <div className="mx-auto max-w-4xl px-6 sm:px-8 lg:px-12">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#14B8A6]">
            <CircleHelp size={22} />
          </div>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl">
            Help & Frequently Asked Questions
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#78716C] dark:text-[#9E9790] sm:text-lg">
            Answers to common questions about AXEL&apos;s multi-source
            workspace, supported formats, and privacy controls.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-6 sm:px-8 lg:px-12">
          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <div
                  key={faq.question}
                  className="overflow-hidden rounded-2xl border border-[#E5E0D8] bg-[#F3F1EC]/60 dark:border-[#36322E] dark:bg-[#211F1D]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#EAE6DF]/60 dark:hover:bg-[#2B2825]"
                  >
                    <span className="text-base font-semibold text-[#1C1917] dark:text-[#F5F3EF]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      size={18}
                      className={`shrink-0 text-[#78716C] transition-transform duration-200 dark:text-[#9E9790] ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#E5E0D8] bg-[#FAF9F6]/70 px-6 py-5 text-sm leading-relaxed text-[#78716C] dark:border-[#36322E] dark:bg-[#181716]/70 dark:text-[#9E9790]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E0D8] bg-[#F3F1EC] p-6 dark:border-[#36322E] dark:bg-[#211F1D]">
            <p className="text-sm text-[#78716C] dark:text-[#9E9790]">
              Looking for setup details or architecture notes?
            </p>
            <div className="flex gap-4 text-sm font-semibold">
              <Link
                to="/docs"
                className="text-[#0F766E] hover:underline dark:text-[#14B8A6]"
              >
                Read Documentation
              </Link>
              <Link
                to="/contact"
                className="text-[#1C1917] hover:text-[#0F766E] dark:text-[#F5F3EF] dark:hover:text-[#14B8A6]"
              >
                Contact
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
