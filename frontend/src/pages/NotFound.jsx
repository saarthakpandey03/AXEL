import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../components/layout/PageShell";

export default function NotFound() {
  const hasToken = Boolean(localStorage.getItem("token"));

  return (
    <PageShell title="Page Not Found">
      <section className="flex min-h-[65vh] items-center justify-center px-6 py-20">
        <div className="max-w-lg text-center">
          <span className="inline-flex rounded-full border border-[#0F766E]/20 bg-[#E6F2F0] px-4 py-1.5 text-xs font-semibold tracking-wider text-[#0F766E] dark:border-[#14B8A6]/25 dark:bg-[#182C29] dark:text-[#14B8A6]">
            404 — NOT FOUND
          </span>

          <h1 className="mt-6 text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl">
            This page doesn&apos;t exist.
          </h1>

          <p className="mt-4 text-base leading-relaxed text-[#78716C] dark:text-[#9E9790]">
            The route you followed may have moved or is not part of AXEL. Let&apos;s
            get you back to familiar ground.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full border border-[#E5E0D8] bg-[#F3F1EC] px-6 py-3 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#0F766E] hover:text-[#0F766E] dark:border-[#36322E] dark:bg-[#242220] dark:text-[#F5F3EF] dark:hover:border-[#14B8A6] dark:hover:text-[#14B8A6]"
            >
              <ArrowLeft size={16} />
              Back to Home
            </Link>

            <Link
              to={hasToken ? "/workspace" : "/signin"}
              className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]"
            >
              {hasToken ? "Open Workspace" : "Start Chat"}
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
