import Link from "next/link";
import { IntakeForm } from "@/components/intake-form";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { MODELS, PRICING_CHECKED_AT, PROVIDERS } from "@/lib/engine/models";
import { LEVER_LABELS } from "@/lib/engine/types";

const LEVERS = [
  {
    key: "downgrade",
    copy: "The cheapest model that still clears your quality bar — placed on a 4-point tier per task type, not on vibes.",
  },
  {
    key: "routing",
    copy: "Send the easy share of traffic one tier lower and keep the hard share where it is. You choose nothing; we state the split.",
  },
  {
    key: "caching",
    copy: "Every repeated system prompt is billed twice today. Cache reads are 90–95% cheaper, and we model the 5-minute TTL honestly.",
  },
  {
    key: "batch",
    copy: "Anything that can wait 24 hours is half price at every provider we cover. Nightly jobs are free money.",
  },
  {
    key: "committed",
    copy: "Meterline buys committed capacity at a discount and passes 20% of list price on. Modelled last so it never double-counts.",
  },
] as const;

const FAQ = [
  {
    q: "Is my data stored?",
    a: "The numbers behind a report are stored so the share link keeps working. Your email is stored separately, is never attached to the public report, and is never shown on the shared page. IP addresses are hashed for rate limiting rather than stored. There are no accounts and no tracking cookies.",
  },
  {
    q: "How accurate is this?",
    a: "Every price is an official list price, checked on 12 Dec 2026 and cited in PRICING_SOURCES.md. The maths is deterministic code with tests. Your real invoice can still differ: enterprise discounts, long-context tiers, retries, and whether your “easy” requests are actually easy.",
  },
  {
    q: "Do you use AI to do the maths?",
    a: "No. A small model only parses your sentence into fields that you review and edit. Every price, quality tier and saving is calculated in code. Turn the AI off and the product is identical.",
  },
  {
    q: "Which models can I compare?",
    a: "OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek and Together AI (open weights) — flagship, mid-tier and smallest, with cache and batch rates for each. If your model is missing, pick the closest one in the same tier; the price difference will be small.",
  },
  {
    q: "Why is the Meterline discount always 20%?",
    a: "Because it is a stated assumption, not a quote. Meterline sells discounted committed capacity; we model a flat 20% off the optimised bill and show it as its own lever so you can ignore it if you never buy capacity.",
  },
  {
    q: "What happens when I give you my email?",
    a: "You get the report link by email, and a human may reply if your savings are large enough to be worth a conversation. Every email has an unsubscribe. Nothing is sold.",
  },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="grain">
          <div className="mx-auto w-full max-w-6xl px-5 pb-10 pt-14 sm:pt-20">
            <div className="max-w-3xl">
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-panel/60 px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden="true" />
                Free · no login · 60 seconds
              </p>
              <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
                Your LLM bill is probably{" "}
                <span className="text-lime">3× too high.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
                Paste your workload. See the cheapest models that still clear your bar,
                and the caching, batch and routing savings you are leaving on the table.
              </p>
              <p className="mt-4 text-xs text-faint">
                {Object.keys(PROVIDERS).length} providers · {MODELS.length} models · list
                prices checked {PRICING_CHECKED_AT}
              </p>
            </div>

            <div className="mt-8">
              <IntakeForm />
            </div>
          </div>
        </section>

        <section aria-labelledby="levers-heading" className="mx-auto w-full max-w-6xl px-5 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="levers-heading" className="text-2xl font-semibold tracking-tight">
                Five levers, applied in one order
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                Most cost calculators add savings up and quietly count the same dollar
                twice. We apply each lever to the bill the previous one left behind, so
                the bar chart adds up to the headline exactly.
              </p>
            </div>
            <Link href="/methodology" className="btn btn-ghost text-[13px]">
              Read the method
            </Link>
          </div>

          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {LEVERS.map((lever, index) => (
              <li key={lever.key} className="panel p-4">
                <span className="num text-[11px] text-lime">0{index + 1}</span>
                <h3 className="mt-1 text-sm font-semibold">
                  {LEVER_LABELS[lever.key]}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{lever.copy}</p>
              </li>
            ))}
          </ol>

          <div className="mt-3 panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] text-muted">
              <strong className="text-text">We will tell you when it is not worth it.</strong>{" "}
              Under $50/month of savings, the report says so and offers a price-drop alert
              instead of a sales call.
            </p>
            <Link href="/example" className="btn btn-ghost shrink-0 text-[13px]">
              See a sample report
            </Link>
          </div>
        </section>

        <section aria-labelledby="faq-heading" className="mx-auto w-full max-w-3xl px-5 pb-8">
          <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight">
            Questions people actually ask
          </h2>
          <div className="mt-5 divide-y divide-line rounded-xl border border-line">
            {FAQ.map((item) => (
              <details key={item.q} className="group px-4 py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium marker:hidden">
                  {item.q}
                  <span
                    aria-hidden="true"
                    className="text-faint transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2 pr-6 text-[13px] leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-12">
          <div className="panel grain flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="max-w-xl">
              <p className="text-[11px] uppercase tracking-[0.14em] text-faint">
                Meterline
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">
                Already know your number? Buy the same tokens for less.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Meterline sells committed-use capacity at a discount and routes each
                request to the cheapest model that can handle it. If a report shows more
                than $1,000/month of headroom, a 20-minute call is usually worth it.
              </p>
            </div>
            <Link
              href="https://meterline.example/talk-to-us"
              className="btn btn-primary shrink-0"
            >
              Talk to Meterline
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
