import { ArrowRight, BookOpen, FileCode, Terminal, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../components/layout/PageShell";

const docSections = [
  {
    icon: BookOpen,
    title: "Getting Started",
    items: [
      "Sign up or log in to create your AXEL session.",
      "Open the Workspace to start a new conversation.",
      "Use the attachment button in the chat composer to upload PDFs, folders, or images, or paste supported URLs directly.",
    ],
  },
  {
    icon: Upload,
    title: "Supported Sources & Loaders",
    items: [
      "Documents: PDF files and standard document formats parsed into indexed text chunks.",
      "Web & Code: Public website URLs and GitHub repository URLs.",
      "Media: YouTube video URLs (via transcripts), image uploads (multimodal vision), and voice recordings.",
    ],
  },
  {
    icon: Terminal,
    title: "Backend Endpoints Overview",
    items: [
      "POST /message — Sends user queries through the classifier, RAG pipeline, and conversation memory.",
      "POST /upload — Ingests documents, folders, and images into vector storage.",
      "POST /transcribe — Transcribes voice input into text for hands-free querying.",
      "GET /health — Reports service health status.",
    ],
  },
  {
    icon: FileCode,
    title: "Workspace Controls & Shortcuts",
    items: [
      "Search Conversations: Quickly locate past chats from the sidebar search modal.",
      "Theme & Preferences: Switch between Light, Dark, and System themes in Settings.",
      "History Control: Toggle local conversation saving or clear saved history anytime.",
    ],
  },
];

export default function DocsPage() {
  const hasToken = Boolean(localStorage.getItem("token"));

  return (
    <PageShell title="Documentation">
      <section className="border-b border-[#E5E0D8] py-16 dark:border-[#36322E] sm:py-24">
        <div className="mx-auto max-w-5xl px-6 sm:px-8 lg:px-12">
          <span className="inline-flex rounded-full border border-[#0F766E]/20 bg-[#E6F2F0] px-3.5 py-1 text-xs font-semibold tracking-wider text-[#0F766E] dark:border-[#14B8A6]/25 dark:bg-[#182C29] dark:text-[#14B8A6]">
            DOCUMENTATION
          </span>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl">
            AXEL Documentation
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#78716C] dark:text-[#9E9790] sm:text-lg">
            A concise guide to using AXEL&apos;s multi-source workspace,
            supported loaders, and core architecture.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-5xl space-y-6 px-6 sm:px-8 lg:px-12">
          {docSections.map((section) => {
            const Icon = section.icon;
            return (
              <div
                key={section.title}
                className="rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC]/70 p-7 dark:border-[#36322E] dark:bg-[#211F1D] sm:p-8"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#14B8A6]">
                    <Icon size={20} />
                  </div>
                  <h2 className="text-xl font-bold text-[#1C1917] dark:text-[#F5F3EF]">
                    {section.title}
                  </h2>
                </div>

                <ul className="mt-5 space-y-3 border-t border-[#E5E0D8] pt-5 dark:border-[#36322E]">
                  {section.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-sm leading-relaxed text-[#78716C] dark:text-[#9E9790]"
                    >
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F766E] dark:bg-[#14B8A6]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
            <Link
              to="/faq"
              className="text-sm font-semibold text-[#0F766E] hover:underline dark:text-[#14B8A6]"
            >
              View Frequently Asked Questions →
            </Link>
            <Link
              to={hasToken ? "/workspace" : "/signin"}
              className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]"
            >
              {hasToken ? "Open Workspace" : "Launch AXEL"}
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
