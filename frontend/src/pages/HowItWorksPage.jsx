import {
  ArrowRight,
  Cpu,
  Database,
  MessageSquare,
  UploadCloud,
} from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../components/layout/PageShell";

const steps = [
  {
    step: "01",
    title: "Add your sources",
    description:
      "Upload PDFs, folders, or images, or paste a website, GitHub repository, or YouTube link into your workspace.",
    icon: UploadCloud,
    details:
      "AXEL's loaders detect the source type automatically and extract clean text, code structure, transcripts, or image context.",
  },
  {
    step: "02",
    title: "Index with embeddings",
    description:
      "Extracted content is split into contextual chunks and stored in ChromaDB vector storage for fast semantic retrieval.",
    icon: Database,
    details:
      "Instead of stuffing entire raw files into a prompt, AXEL indexes your material so only the most relevant passages are retrieved.",
  },
  {
    step: "03",
    title: "Classify & route the query",
    description:
      "When you ask a question, AXEL's router determines whether to answer conversationally or perform retrieval-augmented generation (RAG).",
    icon: Cpu,
    details:
      "Multi-provider fallback helps keep responses reliable across supported AI models.",
  },
  {
    step: "04",
    title: "Receive grounded answers",
    description:
      "AXEL synthesizes a clear answer using retrieved context and your ongoing conversation history.",
    icon: MessageSquare,
    details:
      "Continue asking follow-up questions in the same calm workspace without switching tools.",
  },
];

export default function HowItWorksPage() {
  const hasToken = Boolean(localStorage.getItem("token"));

  return (
    <PageShell title="How It Works">
      <section className="border-b border-[#E5E0D8] py-16 dark:border-[#36322E] sm:py-24">
        <div className="mx-auto max-w-5xl px-6 sm:px-8 lg:px-12">
          <span className="inline-flex rounded-full border border-[#0F766E]/20 bg-[#E6F2F0] px-3.5 py-1 text-xs font-semibold tracking-wider text-[#0F766E] dark:border-[#14B8A6]/25 dark:bg-[#182C29] dark:text-[#14B8A6]">
            WORKFLOW
          </span>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl">
            From raw sources to clear answers in four steps.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#78716C] dark:text-[#9E9790] sm:text-lg">
            Understand how AXEL ingests, indexes, and reasons over your
            documents, repositories, links, and media.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-6 sm:px-8 lg:px-12">
          <div className="grid gap-6 md:grid-cols-2">
            {steps.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex flex-col justify-between rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC]/70 p-7 dark:border-[#36322E] dark:bg-[#211F1D]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#14B8A6]">
                        <Icon size={20} />
                      </div>
                      <span className="text-xs font-bold tracking-widest text-[#78716C] dark:text-[#9E9790]">
                        STEP {item.step}
                      </span>
                    </div>

                    <h2 className="mt-5 text-xl font-bold text-[#1C1917] dark:text-[#F5F3EF]">
                      {item.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#78716C] dark:text-[#9E9790]">
                      {item.description}
                    </p>
                  </div>

                  <p className="mt-5 border-t border-[#E5E0D8] pt-4 text-xs leading-relaxed text-[#78716C] dark:border-[#36322E] dark:text-[#9E9790]">
                    {item.details}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC] p-7 dark:border-[#36322E] dark:bg-[#211F1D]">
            <div>
              <h3 className="text-lg font-bold text-[#1C1917] dark:text-[#F5F3EF]">
                Ready to try it with your own files?
              </h3>
              <p className="mt-1 text-sm text-[#78716C] dark:text-[#9E9790]">
                Open the workspace and attach your first PDF, link, or folder.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/docs"
                className="rounded-full border border-[#E5E0D8] bg-[#FAF9F6] px-5 py-2.5 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#0F766E] hover:text-[#0F766E] dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF] dark:hover:border-[#14B8A6] dark:hover:text-[#14B8A6]"
              >
                Read Docs
              </Link>
              <Link
                to={hasToken ? "/workspace" : "/signin"}
                className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]"
              >
                {hasToken ? "Open Workspace" : "Start Chat"}
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
