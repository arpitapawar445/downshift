import { usd, pct } from "@/lib/format";
import type { ReportTotals, Verdict } from "@/lib/engine/types";

const VERDICT: Record<Verdict, { chip: string; headline: string; sub: string }> = {
  big: {
    chip: "Big win",
    headline: "This is worth a phone call",
    sub: "Your workload is the exact shape Meterline sells to: steady, high-volume, and paying frontier prices for mid-tier work.",
  },
  moderate: {
    chip: "Worth doing",
    headline: "A clean, boring saving",
    sub: "No rewrite required. Two or three changes to how you call the API, and the bill drops.",
  },
  small: {
    chip: "Marginal",
    headline: "Close to efficient already",
    sub: "The remaining savings are real but small. We would rather tell you that than invent a bigger number.",
  },
  none: {
    chip: "Already efficient",
    headline: "You are running lean",
    sub: "Nothing here clears the bar. Keep the setup, and let us tell you when list prices move.",
  },
};

export function SavingsHero({ totals }: { totals: ReportTotals }) {
  const copy = VERDICT[totals.verdict];
  const saving = totals.savingMonthly;
  // A $13/month bill can be "87% cheaper" and still save $11. Leading with the
  // percentage there is technically true and practically misleading, so the
  // small-savings case leads with the verdict and states the dollars instead.
  const isSmall = totals.verdict === "small";
  const showPercent = saving >= 1 && !isSmall;

  return (
    <section aria-labelledby="headline" className="grain">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 pb-10 pt-12 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/70 px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-muted">
            <span
              className="h-1.5 w-1.5 rounded-full bg-lime"
              aria-hidden="true"
            />
            {copy.chip}
          </p>
          <h1
            id="headline"
            className="mt-5 text-4xl font-semibold leading-[1.03] tracking-tight sm:text-5xl"
          >
            {showPercent ? (
              <>
                Cut{" "}
                <span className="num text-lime">{pct(totals.savingPct)}</span> of your
                LLM bill.
              </>
            ) : saving >= 1 ? (
              <>{copy.headline}.</>
            ) : (
              <>You are already running lean.</>
            )}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
            {saving >= 1
              ? `That is ${usd(saving)} a month, or ${usd(
                  totals.savingAnnual,
                )} a year — ${
                  isSmall
                    ? "real, but not worth a migration."
                    : "without changing what your product does."
                }`
              : copy.sub}
          </p>
          {showPercent && (
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-faint">{copy.sub}</p>
          )}
          {showPercent && totals.savingPct >= 85 && (
            <p className="mt-4 max-w-xl rounded-lg border border-warn/25 bg-warn/5 px-3 py-2 text-[13px] leading-relaxed text-warn">
              A number this large rests on one assumption: that the cheaper model still
              clears your bar. Spot-check 100 real requests before you switch. If quality
              drops, raise the bar — the saving will fall, and the report will say so.
            </p>
          )}
        </div>

        <div className="panel p-5 sm:p-6">
          <p className="text-[11px] uppercase tracking-[0.14em] text-faint">The receipt</p>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-baseline">
              <dt className="text-muted">Today</dt>
              <span className="leader" aria-hidden="true" />
              <dd className="num text-base">{usd(totals.baselineMonthly)}/mo</dd>
            </div>
            <div className="flex items-baseline">
              <dt className="text-muted">After optimising</dt>
              <span className="leader" aria-hidden="true" />
              <dd className="num text-base">{usd(totals.optimisedMonthly)}/mo</dd>
            </div>
            <div className="flex items-baseline border-t border-line pt-3">
              <dt className="font-medium text-text">You keep</dt>
              <span className="leader" aria-hidden="true" />
              <dd className="num text-2xl font-semibold text-lime">
                {usd(saving)}/mo
              </dd>
            </div>
          </dl>
          <div className="mt-5 rounded-lg border border-lime/25 bg-lime/5 px-4 py-3">
            <p className="text-[11px] uppercase tracking-[0.12em] text-lime/70">
              Over a year
            </p>
            <p className="num mt-1 text-3xl font-semibold text-lime">
              {usd(totals.savingAnnual)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
