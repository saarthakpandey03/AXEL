import { ArrowRight, Check, Info } from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../components/layout/PageShell";

const plans = [
  {
    name: "Free",
    price: "₹0",
    period: "",
    description: "For trying AXEL and everyday document Q&A.",
    features: [
      "Basic AI Chat",
      "Limited conversations",
      "PDF support",
    ],
    ctaLabel: "Get Started Free",
    popular: false,
  },
  {
    name: "Pro",
    price: "₹499",
    period: "/month",
    description: "Designed for heavy multi-source AI workspace usage.",
    features: [
      "Unlimited AI Chat",
      "PDF & Website analysis",
      "YouTube Assistant",
      "GitHub analysis",
      "Long-term memory",
    ],
    ctaLabel: "Start in Workspace",
    popular: true,
  },
];

export default function PricingPage() {
  const hasToken = Boolean(localStorage.getItem("token"));

  return (
    <PageShell title="Plans">
      <section className="border-b border-[#E5E0D8] py-16 dark:border-[#36322E] sm:py-24">
        <div className="mx-auto max-w-5xl px-6 sm:px-8 lg:px-12">
          <span className="inline-flex rounded-full border border-[#0F766E]/20 bg-[#E6F2F0] px-3.5 py-1 text-xs font-semibold tracking-wider text-[#0F766E] dark:border-[#14B8A6]/25 dark:bg-[#182C29] dark:text-[#14B8A6]">
            PLANS
          </span>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-5xl">
            Simple, transparent workspace plans.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#78716C] dark:text-[#9E9790] sm:text-lg">
            Start with the Free plan in your browser, or explore the Pro tier
            capabilities as AXEL evolves.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-6 sm:px-8 lg:px-12">
          <div className="grid gap-6 md:grid-cols-2">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`relative flex flex-col justify-between rounded-3xl border p-8 ${
                  plan.popular
                    ? "border-[#0F766E] bg-[#E6F2F0]/40 dark:border-[#14B8A6] dark:bg-[#182C29]/40"
                    : "border-[#E5E0D8] bg-[#F3F1EC]/70 dark:border-[#36322E] dark:bg-[#211F1D]"
                }`}
              >
                <div>
                  {plan.popular && (
                    <span className="absolute right-6 top-6 rounded-full bg-[#0F766E] px-3 py-1 text-xs font-semibold text-white dark:bg-[#14B8A6] dark:text-[#181716]">
                      Planned Tier
                    </span>
                  )}

                  <h2 className="text-2xl font-bold text-[#1C1917] dark:text-[#F5F3EF]">
                    {plan.name}
                  </h2>
                  <p className="mt-2 text-sm text-[#78716C] dark:text-[#9E9790]">
                    {plan.description}
                  </p>

                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-black text-[#1C1917] dark:text-[#F5F3EF]">
                      {plan.price}
                    </span>
                    {plan.period && (
                      <span className="text-sm text-[#78716C] dark:text-[#9E9790]">
                        {plan.period}
                      </span>
                    )}
                  </div>

                  <ul className="mt-8 space-y-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2.5">
                        <Check
                          size={17}
                          className="shrink-0 text-[#0F766E] dark:text-[#14B8A6]"
                        />
                        <span className="text-sm text-[#1C1917] dark:text-[#F5F3EF]">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={hasToken ? "/workspace" : "/signin"}
                  className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors ${
                    plan.popular
                      ? "bg-[#0F766E] text-white hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]"
                      : "border border-[#E5E0D8] bg-[#FAF9F6] text-[#1C1917] hover:bg-[#EAE6DF] dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF] dark:hover:bg-[#2B2825]"
                  }`}
                >
                  <span>{hasToken ? "Open Workspace" : plan.ctaLabel}</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[#E5E0D8] bg-[#F3F1EC]/70 p-5 text-sm text-[#78716C] dark:border-[#36322E] dark:bg-[#211F1D] dark:text-[#9E9790]">
            <Info
              size={18}
              className="mt-0.5 shrink-0 text-[#0F766E] dark:text-[#14B8A6]"
            />
            <p>
              Online billing and automated subscription checkout are not yet
              enabled in this deployment. Pricing tiers reflect the planned
              workspace configuration shown inside your account modal.
            </p>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
