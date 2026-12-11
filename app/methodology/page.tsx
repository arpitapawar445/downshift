import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { ROUTING_SPLIT } from "@/lib/engine/compute";
import { MODELS, PROVIDERS } from "@/lib/engine/models";
import { TASK_LABELS, TASK_TYPES, TIER_LABELS } from "@/lib/engine/types";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "How the maths works",
  description:
    "The exact order of the levers, why caching and downgrades never double-count, and what Downshift deliberately does not model.",
  alternates: { canonical: `${SITE.url}/methodology` },
};

const STEPS = [
  {
    n: "01",
    title: "Downgrade",
    body: "Find the cheapest model whose quality tier clears your bar for that task type. Apply it to 100% of the line. This goes first because it replaces the unit prices that every later lever multiplies.",
  },
  {
    n: "02",
    title: "Routing",
    body: "Route the easiest share of traffic one tier below your bar and keep the rest. This is measured on the downgraded model, so it cannot re-claim savings the downgrade already took.",
  },
  {
    n: "03",
    title: "Caching",
    body: "Cache the repeated prefix on the traffic that is actually left. If the line moved to a model with no published cache rate, we report zero.",
  },
  {
    n: "04",
    title: "Batch",
    body: "Discount only the share of requests you said can wait 24 hours, using each provider's published batch or off-peak rate.",
  },
  {
    n: "05",
    title: "Committed capacity",
    body: "20% off whatever remains. Applied last so it compounds with nothing and never inflates an earlier lever.",
  },
];

export default function MethodologyPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-3xl px-5 py-12">
        <p className="text-[11px] uppercase tracking-[0.14em] text-faint">Method</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          The obvious way to calculate savings is wrong.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          Add up “caching saves 30%”, “batch saves 50%”, “a cheaper model saves 75%”
          and you get a number bigger than the bill. Each percentage was measured on a
          different starting price. Downshift applies the levers in one fixed order and
          measures each one on the bill the previous lever left behind — which is why the
          bars on a report add up to the headline exactly, and why some obvious ideas show
          up as zero.
        </p>

        <ol className="mt-8 space-y-3">
          {STEPS.map((step) => (
            <li key={step.n} className="panel p-4">
              <div className="flex gap-3">
                <span className="num shrink-0 text-[11px] text-lime">{step.n}</span>
                <div>
                  <h2 className="text-sm font-semibold">{step.title}</h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{step.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <h2 className="mt-12 text-xl font-semibold tracking-tight">The caching arithmetic</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Caching is the lever most calculators get wrong in two directions. We split each
          request into a repeated prefix and fresh input. The prefix is billed at the
          provider&apos;s cache-read rate, the rest at the input rate. Then we ask how often the
          cache is actually <em>written</em>: with a 5-minute TTL a prefix can be written at
          most 12 times an hour, so a line doing 800 requests a month pays a write on
          almost every request and barely benefits. A line doing 2 million a month pays a
          write on 0.4% of them. Same prompt, very different saving — and the report says
          so instead of quoting a headline 90% off.
        </p>

        <h2 className="mt-10 text-xl font-semibold tracking-tight">Routing splits, and why</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Routing assumes a share of traffic is easy enough for a model one tier lower.
          The share depends on how much difficulty varies inside the task: ticket tagging
          is usually trivial, an agentic run rarely is. These are assumptions, not
          measurements, and they are printed on every report.
        </p>
        <div className="mt-4 overflow-hidden rounded-xl border border-line">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-panel-2/60 text-[11px] uppercase tracking-wide text-faint">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">
                  Task
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Routed to a lower tier
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Why
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {TASK_TYPES.map((task) => (
                <tr key={task}>
                  <td className="px-4 py-2">{TASK_LABELS[task]}</td>
                  <td className="num px-4 py-2 text-lime">
                    {Math.round(ROUTING_SPLIT[task] * 100)}%
                  </td>
                  <td className="px-4 py-2 text-muted">
                    {ROUTING_REASON[task]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="mt-10 text-xl font-semibold tracking-tight">Quality tiers</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Every model gets a tier from 1 to 4 <em>per task type</em>, because a model that
          is excellent at extraction is not automatically good at multi-step tool use.
          Your quality bar sets the floor: “must stay frontier” means tier 4, “good enough”
          means tier 3, “cheapest that works” means tier 2. The scale is deliberately coarse
          — the point is a defensible ordering backed by public leaderboards, not a
          made-up benchmark score. Each placement and its source is in{" "}
          <a
            href={`${SITE.github}/blob/main/MODEL_TIERS.md`}
            className="underline decoration-dotted underline-offset-4 hover:text-text"
          >
            MODEL_TIERS.md
          </a>
          .
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-4">
          {([4, 3, 2, 1] as const).map((tier) => (
            <li key={tier} className="rounded-lg border border-line px-3 py-2">
              <p className="num text-[11px] text-lime">{tier}/4</p>
              <p className="text-[13px] font-medium">{TIER_LABELS[tier]}</p>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 text-xl font-semibold tracking-tight">Prices</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {MODELS.length} models across {Object.keys(PROVIDERS).length} providers, all at
          standard list prices checked {SITE.pricesCheckedAt}. Cache-read, cache-write and
          batch rates are per provider, not guessed. Every number traces to an official
          page listed in{" "}
          <a
            href={`${SITE.github}/blob/main/PRICING_SOURCES.md`}
            className="underline decoration-dotted underline-offset-4 hover:text-text"
          >
            PRICING_SOURCES.md
          </a>
          .
        </p>

        <h2 className="mt-10 text-xl font-semibold tracking-tight">
          What we deliberately do not model
        </h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
          <li>Enterprise or committed discounts you already have — they change the baseline.</li>
          <li>Long-context price tiers, except where a model&apos;s note says otherwise.</li>
          <li>Retries, failed calls, embeddings, and non-token charges (search, OCR, audio).</li>
          <li>
            Reasoning-token inflation. Thinking models can bill 2–5× the output tokens you
            see; if yours does, raise the output-token figure.
          </li>
          <li>
            The “easy requests are actually easy” assumption behind routing. It is the least
            certain number in any report, and the first thing to test with a spot-check.
          </li>
        </ul>

        <div className="mt-10 panel p-5">
          <h2 className="text-base font-semibold">Run it on your own numbers</h2>
          <p className="mt-1 text-[13px] text-muted">
            The engine is pure TypeScript with tests on every lever. The AI only parses
            sentences; it never touches a price.
          </p>
          <Link href="/" className="btn btn-primary mt-4 text-[13px]">
            Cost my workload
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

const ROUTING_REASON: Record<(typeof TASK_TYPES)[number], string> = {
  classification: "Most tickets are short and unambiguous; a small model tags them fine.",
  summarization: "Short documents are easy; long, messy ones are not.",
  rag: "Questions with a clean retrieved answer are easy; multi-hop ones are not.",
  chat: "Small talk and FAQs are easy; escalations and edge cases are not.",
  code: "Boilerplate is easy; anything touching real logic is not.",
  agentic: "Almost every step compounds, so we barely route at all.",
};
