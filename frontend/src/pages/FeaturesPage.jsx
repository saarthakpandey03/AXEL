import {
  ArrowRight,
  Code2,
  FileText,
  Folder,
  Globe,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Mic,
} from "lucide-react";
import { FaYoutube } from "react-icons/fa";
import { Link } from "react-router-dom";
import PageShell from "../components/layout/PageShell";

const capabilitySections = [
  {
    id: "ai-chat",
    eyebrow: "CONVERSATIONAL INTELLIGENCE",
    title: "AI Chat with Context & Routing",
    description:
      "AXEL routes every prompt through an intent classifier and maintains conversation memory across your session, combining general reasoning with retrieved context from your attached sources.",
    icon: MessageSquare,
    highlights: [
      "Session-based conversation memory and persistent chat history",
      "Automatic intent routing between direct chat and RAG retrieval",
      "Provider fallback support for reliable response generation",
    ],
  },
  {
    id: "multi-source",
    eyebrow: "UNIFIED CONTEXT",
    title: "Multi-source Workspace",
    description:
      "Bring documents, repositories, websites, videos, and visual notes into one workspace instead of juggling disconnected tools and browser tabs.",
    icon: Layers,
    highlights: [
      "Query across multiple uploaded sources in a single conversation",
      "Unified vector indexing powered by ChromaDB",
      "Clean, distraction-free workspace with instant conversation search",
    ],
  },
  {
    id: "document-intelligence",
    eyebrow: "DOCUMENT & CODE PARSING",
    title: "Document Intelligence",
    description:
      "Upload PDFs, text documents, and folders, or pass GitHub repository and website URLs. AXEL extracts, chunks, and embeds content so answers stay grounded in your material.",
    icon: FileText,
    highlights: [
      "PDF and document extraction with structured text chunking",
      "Folder ingestion with smart file filtering",
      "Website scraping and GitHub repository file exploration",
    ],
  },
  {
    id: "voice-assistant",
    eyebrow: "AUDIO & MULTIMODAL",
    title: "Voice Assistant & Vision",
    description:
      "Speak naturally with built-in voice transcription or upload screenshots and diagrams for multimodal visual analysis.",
    icon: Mic,
    highlights: [
      "Voice-to-text transcription endpoint directly in the chat bar",
      "Image captioning and visual reasoning for screenshots and diagrams",
      "YouTube transcript extraction for video Q&A and summaries",
    ],
  },
];

const supportedSources = [
  { icon: FileText, name: "PDFs & Docs", detail: "Reports, papers, and notes" },
  { icon: Code2, name: "GitHub Repos", detail: "Repository code and structure" },
  { icon: Globe, name: "Websites", detail: "Docs, articles, and guides" },
  { icon: FaYoutube, name: "YouTube", detail: "Transcripts and summaries" },
  { icon: ImageIcon, name: "Images", detail: "Screenshots and diagrams" },
  { icon: Folder, name: "Folders", detail: "Multi-file directory uploads" },
];

export default function FeaturesPage() {
  const hasToken = Boolean(localStorage.getItem("token"));

  return (
    <PageShell title="Features">
      {/* Header */}
      <section className="border-b border-[#E5E0D8] bg-[#FAF9F6] py-16 dark:border-[#36322E] dark:bg-[#181716] sm:py-24">
        <div className="mx-auto max-w-5xl px-6 sm:px-8 lg:px-12">
          <span className="inline-flex rounded-full border border-[#0F766E]/20 bg-[#E6F2F0] px-3.5 py-1 text-xs font-semibold tracking-wider text-[#0F766E] dark:border-[#14B8A6]/25 dark:bg-[#182C29] dark:text-[#14B8A6]">
            CAPABILITIES
          </span>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl">
            Everything you need to understand your knowledge base.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#78716C] dark:text-[#9E9790] sm:text-lg">
            AXEL combines document parsing, web and repository ingestion, vector
            retrieval, multimodal vision, and voice transcription inside a calm,
            editorial workspace.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to={hasToken ? "/workspace" : "/signin"}
              className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]"
            >
              {hasToken ? "Open Workspace" : "Start Chat"}
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/how-it-works"
              className="inline-flex items-center rounded-full border border-[#E5E0D8] bg-[#F3F1EC] px-6 py-3 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#0F766E] hover:text-[#0F766E] dark:border-[#36322E] dark:bg-[#242220] dark:text-[#F5F3EF] dark:hover:border-[#14B8A6] dark:hover:text-[#14B8A6]"
            >
              See How It Works
            </Link>
          </div>
        </div>
      </section>

      {/* Capability Sections */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-5xl space-y-8 px-6 sm:px-8 lg:px-12">
          {capabilitySections.map((section) => {
            const Icon = section.icon;
            return (
              <div
                key={section.id}
                id={section.id}
                className="scroll-mt-28 rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC]/70 p-7 transition-colors dark:border-[#36322E] dark:bg-[#211F1D] sm:p-10"
              >
                <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                  <div className="max-w-2xl">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#14B8A6]">
                      <Icon size={16} />
                      <span>{section.eyebrow}</span>
                    </div>
                    <h2 className="mt-3 text-2xl font-bold text-[#1C1917] dark:text-[#F5F3EF] sm:text-3xl">
                      {section.title}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-[#78716C] dark:text-[#9E9790] sm:text-base">
                      {section.description}
                    </p>
                  </div>
                </div>

                <ul className="mt-6 grid gap-3 border-t border-[#E5E0D8] pt-6 dark:border-[#36322E] sm:grid-cols-3">
                  {section.highlights.map((item) => (
                    <li
                      key={item}
                      className="rounded-2xl border border-[#E5E0D8] bg-[#FAF9F6] p-4 text-sm text-[#1C1917] dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported Sources Grid */}
      <section className="border-t border-[#E5E0D8] bg-[#F3F1EC] py-16 dark:border-[#36322E] dark:bg-[#211F1D] sm:py-20">
        <div className="mx-auto max-w-5xl px-6 sm:px-8 lg:px-12">
          <h2 className="text-2xl font-bold text-[#1C1917] dark:text-[#F5F3EF] sm:text-3xl">
            Supported Input Sources
          </h2>
          <p className="mt-2 text-sm text-[#78716C] dark:text-[#9E9790]">
            Ingest files, links, and media directly into your AXEL session.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {supportedSources.map((source) => {
              const Icon = source.icon;
              return (
                <div
                  key={source.name}
                  className="flex items-start gap-4 rounded-2xl border border-[#E5E0D8] bg-[#FAF9F6] p-5 dark:border-[#36322E] dark:bg-[#181716]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#14B8A6]">
                    <Icon size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F3EF]">
                      {source.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#78716C] dark:text-[#9E9790]">
                      {source.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
