import { ArrowRight, Compass, Eye, Layers } from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../components/layout/PageShell";

const principles = [
  {
    icon: Eye,
    title: "Calm by design",
    description:
      "Warm, eye-comfortable surfaces and restrained typography help you stay focused during deep research and reading sessions.",
  },
  {
    icon: Layers,
    title: "One workspace, many sources",
    description:
      "Instead of switching between separate PDF tools, code viewers, and video summaries, AXEL brings all your inputs into one conversation.",
  },
  {
    icon: Compass,
    title: "Grounded in your context",
    description:
      "By indexing documents, repositories, and links into vector storage, AXEL retrieves relevant context before answering.",
  },
];

export default function AboutPage() {
  const hasToken = Boolean(localStorage.getItem("token"));

  return (
    <PageShell title="About AXEL">
      <section className="border-b border-[#E5E0D8] py-16 dark:border-[#36322E] sm:py-24">
        <div className="mx-auto max-w-5xl px-6 sm:px-8 lg:px-12">
          <span className="inline-flex rounded-full border border-[#0F766E]/20 bg-[#E6F2F0] px-3.5 py-1 text-xs font-semibold tracking-wider text-[#0F766E] dark:border-[#14B8A6]/25 dark:bg-[#182C29] dark:text-[#14B8A6]">
            ABOUT AXEL
          </span>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl">
            A minimal AI workspace built for clarity.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#78716C] dark:text-[#9E9790] sm:text-lg">
            AXEL was created to solve a simple problem: modern knowledge lives
            across PDFs, GitHub repositories, websites, YouTube videos, images,
            and local folders — yet most AI tools isolate them.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-6 sm:px-8 lg:px-12">
          <div className="grid gap-6 md:grid-cols-3">
            {principles.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC]/70 p-7 dark:border-[#36322E] dark:bg-[#211F1D]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#14B8A6]">
                    <Icon size={20} />
                  </div>
                  <h2 className="mt-5 text-lg font-bold text-[#1C1917] dark:text-[#F5F3EF]">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#78716C] dark:text-[#9E9790]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC] p-8 dark:border-[#36322E] dark:bg-[#211F1D]">
            <div>
              <h3 className="text-xl font-bold text-[#1C1917] dark:text-[#F5F3EF]">
                Explore AXEL in action
              </h3>
              <p className="mt-1 text-sm text-[#78716C] dark:text-[#9E9790]">
                Start a session in the workspace or review our feature overview.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/features"
                className="rounded-full border border-[#E5E0D8] bg-[#FAF9F6] px-5 py-2.5 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#0F766E] hover:text-[#0F766E] dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF] dark:hover:border-[#14B8A6] dark:hover:text-[#14B8A6]"
              >
                Explore Features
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
