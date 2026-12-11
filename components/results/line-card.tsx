import { usd, pct, compactNum } from "@/lib/format";
import {
  LEVER_LABELS,
  QUALITY_LABELS,
  TASK_LABELS,
  TIER_LABELS,
  type LineResult,
  type QualityTier,
} from "@/lib/engine/types";
import { cn } from "@/lib/cn";

function TierBadge({ tier }: { tier: QualityTier }) {
  const tone =
    tier === 4
      ? "border-lime/35 text-lime"
      : tier === 3
        ? "border-sky-400/30 text-sky-300"
        : tier === 2
          ? "border-line text-muted"
          : "border-line text-faint";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium",
        tone,
      )}
    >
      {TIER_LABELS[tier]} <span className="num opacity-60">{tier}/4</span>
    </span>
  );
}

export function LineCard({ result, index }: { result: LineResult; index: number }) {
  const { line, currentModel, recommendedModel } = result;
  const applied = result.steps.filter((step) => step.applied && step.saving > 0.005);

  return (
    <section className="panel overflow-hidden" aria-labelledby={`line-${line.id}`}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line/80 bg-panel-2/40 px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="num text-[11px] text-faint">0{index + 1}</span>
            <h3 id={`line-${line.id}`} className="truncate text-base font-semibold">
              {line.label}
            </h3>
          </div>
          <p className="mt-1 text-[12px] text-faint">
            {TASK_LABELS[line.task]} · {QUALITY_LABELS[line.quality]} ·{" "}
            {compactNum(line.requestsPerMonth)} requests/mo · {compactNum(line.inputTokens)} in
            / {compactNum(line.outputTokens)} out
          </p>
        </div>
        <div className="text-right">
          <p className="num text-xl font-semibold text-lime">
            {result.savingMonthly >= 0.01 ? `−${usd(result.savingMonthly)}` : "—"}
          </p>
          <p className="text-[11px] text-faint">
            {result.savingMonthly >= 0.01
              ? `${pct(result.savingPct)} less per month`
              : "no saving on this line"}
          </p>
        </div>
      </header>

      <div className="px-5 py-4">
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-ink-2/60 px-3 py-2.5">
          <ModelChip name={currentModel.name} provider={currentModel.providerLabel} muted />
          <span aria-hidden="true" className="text-faint">
            →
          </span>
          <ModelChip
            name={recommendedModel.name}
            provider={recommendedModel.providerLabel}
            highlight={result.downgraded}
          />
          {!result.downgraded && (
            <span className="rounded border border-line px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-faint">
              keep
            </span>
          )}
          <span className="ml-auto num text-[12px] text-faint">
            {usd(result.baselineMonthly)} → {usd(result.optimisedMonthly)} /mo
          </span>
        </div>

        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          {result.recommendationReason}
        </p>

        {applied.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {applied.map((step) => (
              <li key={step.lever} className="flex gap-2 text-[13px] leading-relaxed">
                <span className="mt-0.5 w-16 shrink-0 text-[11px] uppercase tracking-wide text-faint">
                  {LEVER_LABELS[step.lever].split(" ")[0]}
                </span>
                <span className="text-muted">
                  {step.detail}{" "}
                  <span className="num whitespace-nowrap text-lime">
                    −{usd(step.saving)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-lg border border-line bg-ink-2/60 px-3 py-2 text-[13px] text-faint">
            No lever moves this line. That is a finding, not a failure — we would rather
            show you a zero than a fake saving.
          </p>
        )}

        <div className="mt-5">
          <h4 className="text-[11px] uppercase tracking-[0.12em] text-faint">
            Three real options for this line{" "}
            <span className="normal-case tracking-normal">
              — list price, before caching, batch and routing
            </span>
          </h4>
          <ul className="mt-2 divide-y divide-line/70">
            {result.options.map((option) => {
              const isRecommended = option.modelId === recommendedModel.id;
              return (
                <li key={option.modelId} className="py-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[13px] font-medium">{option.name}</span>
                    {isRecommended && (
                      <span className="rounded bg-lime px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-lime-ink">
                        pick
                      </span>
                    )}
                    <TierBadge tier={option.qualityTier} />
                    <span className="num ml-auto text-[13px] text-text">
                      {usd(option.monthlyCost)}
                      <span className="ml-2 text-[11px] text-faint">
                        {option.deltaMonthly > 0.5
                          ? `${usd(option.deltaMonthly)} less`
                          : option.deltaMonthly < -0.5
                            ? `${usd(Math.abs(option.deltaMonthly))} more`
                            : "same"}
                      </span>
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-faint">
                    {option.tradeoff}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

function ModelChip({
  name,
  provider,
  highlight,
  muted,
}: {
  name: string;
  provider: string;
  highlight?: boolean;
  muted?: boolean;
}) {
  return (
    <span className="inline-flex min-w-0 flex-col">
      <span
        className={cn(
          "truncate text-[13px] font-medium",
          highlight ? "text-lime" : muted ? "text-muted" : "text-text",
        )}
      >
        {name}
      </span>
      <span className="text-[10px] uppercase tracking-wide text-faint">{provider}</span>
    </span>
  );
}
