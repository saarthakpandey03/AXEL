import { ArrowUpRight, Mail } from "lucide-react";
import { FaLinkedin, FaGithub } from "react-icons/fa";

export default function Footer() {
  const product = ["Features", "Workflow", "AI Agent", "Live Demo"];
  const resources = ["Documentation", "GitHub", "API", "Changelog"];
  const company = ["About", "Contact", "Privacy", "Terms"];

  return (
    <footer className="axel-site-footer relative overflow-hidden bg-[#F3F1EC] pt-20 pb-10 text-[#1C1917] transition-colors dark:bg-[#1E1C1A] dark:text-[#F5F3EF]">
      <div className="relative mx-auto max-w-7xl px-6 sm:px-8">
        <div className="grid gap-12 sm:gap-14 lg:grid-cols-4">
          <div>
            <h2 className="text-3xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF]">AXEL</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#78716C] dark:text-[#9E9790]">
              The minimal AI workspace for understanding documents, repositories, websites, videos and more.
            </p>

            <div className="mt-6 flex gap-3">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E0D8] bg-white text-[#78716C] transition-colors hover:bg-[#EAE6DF] hover:text-[#0F766E] dark:border-[#36322E] dark:bg-[#242220] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#14B8A6]"
              >
                <FaGithub size={16} />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E0D8] bg-white text-[#78716C] transition-colors hover:bg-[#EAE6DF] hover:text-[#0F766E] dark:border-[#36322E] dark:bg-[#242220] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#14B8A6]"
              >
                <FaLinkedin size={16} />
              </a>
              <a
                href="mailto:contact@axel.ai"
                aria-label="Email"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E0D8] bg-white text-[#78716C] transition-colors hover:bg-[#EAE6DF] hover:text-[#0F766E] dark:border-[#36322E] dark:bg-[#242220] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#14B8A6]"
              >
                <Mail size={16} />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1917] dark:text-[#F5F3EF]">Product</h3>
            <div className="mt-4 space-y-2.5">
              {product.map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase().replace(" ", "-")}`}
                  className="group flex items-center gap-1.5 text-sm text-[#78716C] transition-colors hover:text-[#0F766E] dark:text-[#9E9790] dark:hover:text-[#14B8A6]"
                >
                  {item}
                  <ArrowUpRight size={13} className="opacity-0 transition-opacity group-hover:opacity-100" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1917] dark:text-[#F5F3EF]">Resources</h3>
            <div className="mt-4 space-y-2.5">
              {resources.map((item) => (
                <a
                  key={item}
                  href="#"
                  className="group flex items-center gap-1.5 text-sm text-[#78716C] transition-colors hover:text-[#0F766E] dark:text-[#9E9790] dark:hover:text-[#14B8A6]"
                >
                  {item}
                  <ArrowUpRight size={13} className="opacity-0 transition-opacity group-hover:opacity-100" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1917] dark:text-[#F5F3EF]">Company</h3>
            <div className="mt-4 space-y-2.5">
              {company.map((item) => (
                <a
                  key={item}
                  href="#"
                  className="group flex items-center gap-1.5 text-sm text-[#78716C] transition-colors hover:text-[#0F766E] dark:text-[#9E9790] dark:hover:text-[#14B8A6]"
                >
                  {item}
                  <ArrowUpRight size={13} className="opacity-0 transition-opacity group-hover:opacity-100" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-[#E5E0D8] pt-6 text-xs text-[#78716C] dark:border-[#36322E] dark:text-[#9E9790] md:flex-row">
          <p>© 2026 AXEL. All rights reserved.</p>
          <p>Editorial AI Workspace inspired by Claude & Notion</p>
        </div>
      </div>
    </footer>
  );
}
