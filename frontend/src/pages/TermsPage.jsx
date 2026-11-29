import { AlertCircle, FileCheck } from "lucide-react";
import PageShell from "../components/layout/PageShell";

const sections = [
  {
    title: "1. Workspace Usage",
    body: "AXEL provides an AI-assisted workspace for analyzing documents, websites, repositories, transcripts, images, and audio you provide. You are responsible for ensuring you have the right to upload or reference any content submitted to the workspace.",
  },
  {
    title: "2. Your Content",
    body: "You retain ownership of the documents, code, media, and prompts you upload to AXEL. Submitted content is processed solely to deliver workspace indexing, retrieval, transcription, and conversational responses.",
  },
  {
    title: "3. AI-Generated Output Disclaimer",
    body: "AI-generated responses may occasionally contain inaccuracies, omissions, or outdated information. Always verify important technical, legal, financial, or factual conclusions against your original source materials.",
  },
  {
    title: "4. Acceptable Use",
    body: "Do not use AXEL to process unlawful material, attempt unauthorized access to backend services, or disrupt workspace availability for others.",
  },
  {
    title: "5. Service Availability & Changes",
    body: "Features, supported AI providers, and plan configurations may evolve over time as AXEL is developed and maintained.",
  },
];

export default function TermsPage() {
  return (
    <PageShell title="Terms of Service">
      <section className="border-b border-[#E5E0D8] py-16 dark:border-[#36322E] sm:py-24">
        <div className="mx-auto max-w-4xl px-6 sm:px-8 lg:px-12">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#14B8A6]">
            <FileCheck size={22} />
          </div>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl">
            Terms of Service
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#78716C] dark:text-[#9E9790]">
            Structured draft terms governing use of the AXEL AI workspace.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-4xl space-y-6 px-6 sm:px-8 lg:px-12">
          <div className="flex items-start gap-3 rounded-2xl border border-[#0F766E]/25 bg-[#E6F2F0]/60 p-5 text-sm text-[#1C1917] dark:border-[#14B8A6]/30 dark:bg-[#182C29]/60 dark:text-[#F5F3EF]">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-[#0F766E] dark:text-[#14B8A6]"
            />
            <div>
              <p className="font-semibold">Draft Notice — Legal Review Required</p>
              <p className="mt-1 text-xs leading-relaxed text-[#78716C] dark:text-[#9E9790]">
                These terms are a structured draft for review. Before public
                production launch, the project owner should add governing law,
                company/operator name, liability terms, and official legal
                contact details.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {sections.map((section) => (
              <div
                key={section.title}
                className="rounded-2xl border border-[#E5E0D8] bg-[#F3F1EC]/60 p-6 dark:border-[#36322E] dark:bg-[#211F1D]"
              >
                <h2 className="text-lg font-bold text-[#1C1917] dark:text-[#F5F3EF]">
                  {section.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#78716C] dark:text-[#9E9790]">
                  {section.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
