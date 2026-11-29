import { BookOpen, CircleHelp, Info, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../components/layout/PageShell";

export default function ContactPage() {
  return (
    <PageShell title="Contact">
      <section className="border-b border-[#E5E0D8] py-16 dark:border-[#36322E] sm:py-24">
        <div className="mx-auto max-w-4xl px-6 sm:px-8 lg:px-12">
          <span className="inline-flex rounded-full border border-[#0F766E]/20 bg-[#E6F2F0] px-3.5 py-1 text-xs font-semibold tracking-wider text-[#0F766E] dark:border-[#14B8A6]/25 dark:bg-[#182C29] dark:text-[#14B8A6]">
            CONTACT
          </span>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl">
            Contact & Support
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#78716C] dark:text-[#9E9790] sm:text-lg">
            Resources for getting help with AXEL, reporting issues, or checking
            deployment configuration.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-4xl space-y-6 px-6 sm:px-8 lg:px-12">
          <div className="rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC] p-7 dark:border-[#36322E] dark:bg-[#211F1D] sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#14B8A6]">
                <Mail size={20} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#1C1917] dark:text-[#F5F3EF]">
                  Direct Support Channel Not Configured
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#78716C] dark:text-[#9E9790]">
                  A dedicated contact form backend endpoint and public support
                  email address have not been configured for this AXEL
                  deployment yet. Rather than displaying a placeholder form that
                  does not deliver messages, direct messaging is disabled until
                  configured by the site administrator.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#E5E0D8] bg-[#FAF9F6] p-4 text-xs leading-relaxed text-[#78716C] dark:border-[#36322E] dark:bg-[#181716] dark:text-[#9E9790]">
              <Info
                size={16}
                className="mt-0.5 shrink-0 text-[#0F766E] dark:text-[#14B8A6]"
              />
              <span>
                Administrator note: Configure a support email address or connect
                a contact submission endpoint to enable direct inquiries here.
              </span>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <Link
              to="/faq"
              className="group rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC]/60 p-7 transition-colors hover:border-[#0F766E] dark:border-[#36322E] dark:bg-[#211F1D] dark:hover:border-[#14B8A6]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#14B8A6]">
                <CircleHelp size={20} />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#1C1917] group-hover:text-[#0F766E] dark:text-[#F5F3EF] dark:group-hover:text-[#14B8A6]">
                Help & FAQs
              </h3>
              <p className="mt-2 text-sm text-[#78716C] dark:text-[#9E9790]">
                Browse answers on supported file types, conversation history,
                and workspace behavior.
              </p>
            </Link>

            <Link
              to="/docs"
              className="group rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC]/60 p-7 transition-colors hover:border-[#0F766E] dark:border-[#36322E] dark:bg-[#211F1D] dark:hover:border-[#14B8A6]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#14B8A6]">
                <BookOpen size={20} />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#1C1917] group-hover:text-[#0F766E] dark:text-[#F5F3EF] dark:group-hover:text-[#14B8A6]">
                Documentation
              </h3>
              <p className="mt-2 text-sm text-[#78716C] dark:text-[#9E9790]">
                Review workspace guides, source loaders, and backend API
                endpoints.
              </p>
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
