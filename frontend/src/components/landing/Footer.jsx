import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const productLinks = [
  { label: "Features", to: "/features" },
  { label: "AI Chat", to: "/features#ai-chat" },
  { label: "Multi-source Workspace", to: "/features#multi-source" },
  { label: "Document Intelligence", to: "/features#document-intelligence" },
  { label: "Voice Assistant", to: "/features#voice-assistant" },
  { label: "Plans", to: "/pricing" },
];

const resourceLinks = [
  { label: "How It Works", to: "/how-it-works" },
  { label: "Documentation", to: "/docs" },
  { label: "Help & FAQs", to: "/faq" },
  { label: "Contact Us", to: "/contact" },
];

const companyLinks = [
  { label: "About AXEL", to: "/about" },
  { label: "Privacy Policy", to: "/privacy" },
  { label: "Terms of Service", to: "/terms" },
];

function FooterColumn({ title, links }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1917] dark:text-[#F5F3EF]">
        {title}
      </h3>
      <ul className="mt-4 space-y-2.5">
        {links.map(({ label, to }) => (
          <li key={label}>
            <Link
              to={to}
              className="group inline-flex items-center gap-1.5 text-sm text-[#78716C] transition-colors duration-150 hover:text-[#0F766E] dark:text-[#9E9790] dark:hover:text-[#14B8A6]"
            >
              <span>{label}</span>
              <ArrowUpRight
                size={13}
                className="opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const hasToken = Boolean(localStorage.getItem("token"));

  return (
    <footer className="axel-site-footer relative overflow-hidden border-t border-[#E5E0D8] bg-[#F3F1EC] pt-16 pb-10 text-[#1C1917] transition-colors duration-300 dark:border-[#36322E] dark:bg-[#1E1C1A] dark:text-[#F5F3EF]">
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-12">
          {/* Column 1 — AXEL */}
          <div className="max-w-xs">
            <Link to="/" className="inline-block">
              <span className="text-2xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-3xl">
                AXEL
              </span>
              <span className="block text-xs font-medium text-[#78716C] dark:text-[#9E9790]">
                AI Workspace
              </span>
            </Link>

            <p className="mt-4 text-sm leading-relaxed text-[#78716C] dark:text-[#9E9790]">
              An AI-powered multi-source workspace for understanding PDFs,
              websites, GitHub repositories, YouTube videos, images, and
              folders in one calm conversation.
            </p>

            <div className="mt-6">
              <Link
                to={hasToken ? "/workspace" : "/signin"}
                className="group inline-flex items-center gap-2 rounded-full border border-[#E5E0D8] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#1C1917] transition-colors duration-150 hover:border-[#0F766E] hover:text-[#0F766E] dark:border-[#36322E] dark:bg-[#242220] dark:text-[#F5F3EF] dark:hover:border-[#14B8A6] dark:hover:text-[#14B8A6]"
              >
                <span>{hasToken ? "Open Workspace" : "Start Chat"}</span>
                <ArrowRight
                  size={14}
                  className="transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </div>

          {/* Column 2 — Product */}
          <FooterColumn title="Product" links={productLinks} />

          {/* Column 3 — Resources */}
          <FooterColumn title="Resources" links={resourceLinks} />

          {/* Column 4 — Company */}
          <FooterColumn title="Company" links={companyLinks} />
        </div>

        {/* Bottom Section */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#E5E0D8] pt-6 text-xs text-[#78716C] dark:border-[#36322E] dark:text-[#9E9790] md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p>© {currentYear} AXEL. All rights reserved.</p>
            <span className="hidden text-[#E5E0D8] dark:text-[#36322E] md:inline">
              •
            </span>
            <p>Built with care for calm, focused work.</p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/privacy"
              className="transition-colors hover:text-[#0F766E] dark:hover:text-[#14B8A6]"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms"
              className="transition-colors hover:text-[#0F766E] dark:hover:text-[#14B8A6]"
            >
              Terms of Service
            </Link>
            <Link
              to="/contact"
              className="transition-colors hover:text-[#0F766E] dark:hover:text-[#14B8A6]"
            >
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
