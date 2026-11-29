import { AlertCircle, Shield } from "lucide-react";
import PageShell from "../components/layout/PageShell";

const sections = [
  {
    title: "1. Account & Authentication Data",
    body: "When you register or sign in, AXEL stores authentication credentials and session tokens (such as JWT tokens and basic user profile fields) required to authenticate your workspace requests.",
  },
  {
    title: "2. Uploaded Sources & Queries",
    body: "Files (such as PDFs, folders, and images), URLs (websites, GitHub repositories, YouTube links), voice recordings, and chat prompts you submit are processed by AXEL's backend services to extract text, transcribe audio, generate embeddings in ChromaDB vector storage, and produce AI responses.",
  },
  {
    title: "3. Local Browser Storage & Preferences",
    body: "AXEL stores UI preferences (such as theme selection, enter-to-send, notification settings, and optional local chat history) in your browser's localStorage. You can toggle chat history saving or clear locally saved conversations anytime from Settings.",
  },
  {
    title: "4. Third-Party AI Providers",
    body: "Prompts and retrieved source context may be transmitted to configured AI model providers to generate responses. Specific provider retention policies depend on the API providers configured in your deployment.",
  },
  {
    title: "5. Data Control & Deletion",
    body: "You can clear locally saved chat history directly in the Workspace Settings panel and sign out to clear active session tokens from your browser. Server-side deletion and formal data export workflows should be confirmed by the deployment operator.",
  },
];

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy Policy">
      <section className="border-b border-[#E5E0D8] py-16 dark:border-[#36322E] sm:py-24">
        <div className="mx-auto max-w-4xl px-6 sm:px-8 lg:px-12">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#14B8A6]">
            <Shield size={22} />
          </div>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#78716C] dark:text-[#9E9790]">
            Structured draft describing how AXEL handles account data, uploaded
            sources, and local browser storage.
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
                This policy is a structured draft reflecting AXEL&apos;s current
                technical architecture. Before public production use, the
                project owner should review and add entity details, data
                retention periods, jurisdiction clauses, and a verified privacy
                contact address.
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
