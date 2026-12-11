import { usd, usdCompact, pct } from "@/lib/format";
import { LEVER_LABELS, LEVER_ORDER, type ReportTotals } from "@/lib/engine/types";

const LEVER_NOTE: Record<string, string> = {
  downgrade: "Applied first, because it changes every price below it.",
  routing: "Measured on the downgraded model.",
  caching: "Applied to the traffic that is actually left.",
  batch: "Only on the share you marked as able to wait.",
  committed: "Applied last, on what survives everything else.",
};

export function LeverChart({ totals }: { totals: ReportTotals }) {
  const max = Math.max(...LEVER_ORDER.map((lever) => totals.leverTotals[lever]), 1);
  const total = totals.savingMonthly;
  const highest = Math.max(
    ...LEVER_ORDER.map((lever) => totals.leverTotals[lever]),
  );

  return (
    <section aria-labelledby="levers-title" className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="levers-title" className="text-lg font-semibold tracking-tight">
          Where the money comes from
        </h2>
        <p className="text-[11px] uppercase tracking-[0.12em] text-faint">
          each bar measured on what the previous one left
        </p>
      </div>

      <ul className="mt-5 space-y-4">
        {LEVER_ORDER.map((lever) => {
          const value = totals.leverTotals[lever];
          const width = Math.max(value > 0 ? 2 : 0, (value / max) * 100);
          const share = total > 0 ? (value / total) * 100 : 0;
          const isTop = value > 0 && value === highest;
          return (
            <li key={lever}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="text-sm text-text">{LEVER_LABELS[lever]}</span>
                <span className="num text-sm text-muted">
                  {value >= 0.01 ? usd(value) : "—"}
                  {value >= 0.01 && (
                    <span className="ml-2 text-[11px] text-faint">
                      {share < 9.5 ? pct(share, 1) : pct(share)} of saving
                    </span>
                  )}
                </span>
              </div>
              <div
                role="img"
                aria-label={`${LEVER_LABELS[lever]}: ${usd(value)} per month${
                  share > 0 ? `, ${pct(share)} of the total saving` : ""
                }`}
                className="h-2 w-full overflow-hidden rounded-full bg-[#191c24]"
              >
                <div
                  className={isTop ? "h-full rounded-full bg-lime" : "h-full rounded-full bg-lime/45"}
                  style={{ width: `${width}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-faint">{LEVER_NOTE[lever]}</p>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-sm font-medium">Total</span>
        <span className="num text-sm text-lime">{usdCompact(total)}/month</span>
      </div>
    </section>
  );
}
