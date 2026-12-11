import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { SavingsHero } from "@/components/results/hero";
import { LeverChart } from "@/components/results/lever-chart";
import { LineCard } from "@/components/results/line-card";
import { LeadForm } from "@/components/results/lead-form";
import { ShareRow } from "@/components/results/share-row";
import { usd, pct } from "@/lib/format";
import { SITE } from "@/lib/site";
import type { Report } from "@/lib/engine/types";

interface ResultsViewProps {
  report: Report;
  reportId?: string;
  isExample?: boolean;
  publicUrl: string;
}

export function ResultsView({ report, reportId, isExample, publicUrl }: ResultsViewProps) {
  const { totals } = report;
  const big = totals.savingMonthly >= 1000;
  const tiny = totals.savingMonthly < 50;

  return (
    <>
      <SiteHeader />
      <main id="main">
        {isExample && (
          <div className="border-b border-line bg-panel/60">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-2 text-[12px] text-muted">
              <p>
                This is a worked example, not your data. It is the support-bot workload
                from the brief, computed live.
              </p>
              <Link href="/" className="text-lime hover:underline">
                Cost my own workload →
              </Link>
            </div>
          </div>
        )}

        <SavingsHero totals={totals} />

        <div className="mx-auto grid w-full max-w-6xl gap-5 px-5 pb-8 lg:grid-cols-[1.55fr_1fr] lg:items-start">
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">
                  Line by line
                </h2>
                <p className="mt-1 text-[13px] text-muted">
                  {report.lines.length} {report.lines.length === 1 ? "line" : "lines"} of
                  workload, {usd(totals.baselineMonthly)} of monthly spend.
                </p>
              </div>
              {totals.savingPct > 0 && (
                <p className="num text-[13px] text-lime">
                  −{pct(totals.savingPct)} overall
                </p>
              )}
            </div>

            {report.lines.map((line, index) => (
              <LineCard key={line.line.id} result={line} index={index} />
            ))}

            <details className="panel px-5 py-4">
              <summary className="cursor-pointer text-sm font-medium">
                Assumptions behind these numbers
              </summary>
              <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-muted">
                {report.assumptions.map((assumption) => (
                  <li key={assumption} className="flex gap-2">
                    <span aria-hidden="true" className="text-lime">
                      ·
                    </span>
                    <span>{assumption}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[12px] text-faint">
                Prices checked {SITE.pricesCheckedAt}. Every price has a source link in the{" "}
                <a
                  href={`${SITE.github}/blob/main/PRICING_SOURCES.md`}
                  className="underline decoration-dotted underline-offset-4 hover:text-text"
                >
                  pricing sources
                </a>
                . Model tier placements are argued in{" "}
                <a
                  href={`${SITE.github}/blob/main/MODEL_TIERS.md`}
                  className="underline decoration-dotted underline-offset-4 hover:text-text"
                >
                  model tiers
                </a>
                .
              </p>
            </details>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-20">
            <LeverChart totals={totals} />

            {big ? (
              <div className="panel grain overflow-hidden">
                <div className="border-b border-line/80 px-5 py-4">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-faint">
                    Meterline
                  </p>
                  <h2 className="mt-1 text-lg font-semibold tracking-tight">
                    Capture the last {usd(totals.leverTotals.committed)} too
                  </h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">
                    You have {usd(totals.savingMonthly)}/month of headroom. Meterline sells
                    committed capacity at a discount on top of it, and routes each request
                    to the cheapest model that can take it. A 20-minute call tells you what
                    your real invoice would look like.
                  </p>
                </div>
                <div className="flex items-baseline justify-between px-5 py-3 text-[13px]">
                  <span className="text-muted">Modelled committed discount</span>
                  <span className="num text-lime">
                    {usd(totals.leverTotals.committed)}/mo
                  </span>
                </div>
                <div className="px-5 pb-5">
                  <a
                    href="https://meterline.example/talk-to-us"
                    className="btn btn-primary w-full"
                  >
                    Book a call
                  </a>
                  <p className="mt-2 text-center text-[11px] text-faint">
                    No pitch deck. Bring your invoice.
                  </p>
                </div>
              </div>
            ) : (
              <div className="panel p-5">
                <h2 className="text-base font-semibold">
                  {tiny ? "We will not invent a bigger number" : "Not worth a sales call"}
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  {tiny
                    ? `At ${usd(
                        totals.savingMonthly,
                      )}/month, this is noise. The honest answer is that your setup is fine. The one thing worth watching is price changes.`
                    : `You are leaving ${usd(
                        totals.savingMonthly,
                      )}/month on the table — real, but not enough to justify a contract. Do the caching and batch work and check back after your next price change.`}
                </p>
                <Link href="/" className="btn btn-ghost mt-4 w-full text-[13px]">
                  Cost another workload
                </Link>
              </div>
            )}

            <div className="panel">
              {reportId ? (
                <LeadForm
                  reportId={reportId}
                  variant={tiny ? "price_alerts" : "report"}
                  savingMonthly={totals.savingMonthly}
                />
              ) : (
                <div className="p-5">
                  <h2 className="text-base font-semibold">Your numbers, not mine</h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">
                    This example is public. Run your own workload to get a report with your
                    volumes, your models and your shareable link.
                  </p>
                  <Link href="/" className="btn btn-primary mt-4 w-full text-[13px]">
                    Cost my workload
                  </Link>
                </div>
              )}
            </div>

            <div className="panel p-5">
              <h2 className="text-[11px] uppercase tracking-[0.12em] text-faint">
                Share it
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Anyone with the link sees the models, volumes and savings. Email and
                company stay out of the public version.
              </p>
              <div className="mt-3">
                <ShareRow
                  url={publicUrl}
                  savingsLabel={`${usd(totals.savingMonthly)}/month`}
                />
              </div>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
