"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_MODEL_BY_PROVIDER, MODELS, PROVIDERS } from "@/lib/engine/models";
import {
  QUALITY_LABELS,
  QUALITY_REQUIREMENTS,
  TASK_LABELS,
  TASK_TYPES,
  type Model,
  type ProviderId,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/engine/types";
import { standardCost } from "@/lib/engine/compute";
import { usd } from "@/lib/format";
import { AI_EXAMPLES, PRESETS } from "@/lib/presets";
import { cn } from "@/lib/cn";

const STORAGE_KEY = "downshift.workload.v1";
const AI_PREF_KEY = "downshift.ai-visible.v1";

type FormLine = WorkloadLine & { inferred?: string[]; resolvedNote?: string };

interface InferredMeta {
  summary?: string;
  count: number;
  rules?: boolean;
}

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `line-${Date.now().toString(36)}-${idCounter}`;
}

function defaultLine(): FormLine {
  return {
    id: nextId(),
    label: "Chat assistant",
    provider: "openai",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 20_000,
    inputTokens: 1_500,
    outputTokens: 300,
    task: "chat",
    quality: "good_enough",
    cacheablePrefixPct: 60,
    batchablePct: 0,
  };
}

function toFormLine(line: WorkloadLine): FormLine {
  return { ...line, id: line.id || nextId() };
}

function stripMeta(line: FormLine): WorkloadLine {
  return {
    id: line.id,
    label: line.label,
    provider: line.provider,
    modelId: line.modelId,
    requestsPerMonth: line.requestsPerMonth,
    inputTokens: line.inputTokens,
    outputTokens: line.outputTokens,
    task: line.task,
    quality: line.quality,
    cacheablePrefixPct: line.cacheablePrefixPct,
    batchablePct: line.batchablePct,
  };
}

export function IntakeForm() {
  const router = useRouter();
  const [lines, setLines] = useState<FormLine[]>([defaultLine()]);
  const [hydrated, setHydrated] = useState(false);
  const [aiVisible, setAiVisible] = useState(true);
  const [description, setDescription] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<InferredMeta | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Restore what the visitor typed last time. Deliberately deferred to an
  // effect so the server-rendered markup matches the first client render.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { lines?: FormLine[] };
        if (Array.isArray(parsed.lines) && parsed.lines.length > 0) {
          setLines(parsed.lines.map(toFormLine));
        }
      }
      const aiPref = window.localStorage.getItem(AI_PREF_KEY);
      if (aiPref === "off") setAiVisible(false);
    } catch {
      // Corrupt storage is not worth an error state — start fresh.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines }));
    } catch {
      // Private mode / quota: the form still works, it just will not persist.
    }
  }, [lines, hydrated]);

  const inferredCount = useMemo(
    () => lines.reduce((total, line) => total + (line.inferred?.length ?? 0), 0),
    [lines],
  );

  const update = useCallback((id: string, patch: Partial<FormLine>) => {
    setLines((current) =>
      current.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    );
  }, []);

  const clearInferred = useCallback((id: string, field: string) => {
    setLines((current) =>
      current.map((line) => {
        if (line.id !== id || !line.inferred) return line;
        const inferred = line.inferred.filter((f) => f !== field);
        return { ...line, inferred };
      }),
    );
  }, []);

  const addLine = () => {
    setLines((current) => (current.length >= 12 ? current : [...current, { ...defaultLine(), label: `Line ${current.length + 1}` }]));
  };

  const removeLine = (id: string) => {
    setLines((current) => (current.length <= 1 ? current : current.filter((line) => line.id !== id)));
  };

  const applyPreset = (presetId: string) => {
    const preset = PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setLines(preset.lines.map((line) => ({ ...toFormLine(line), inferred: [] })));
    setAiNotice(null);
    setSubmitError(null);
  };

  const reset = () => {
    setLines([defaultLine()]);
    setAiNotice(null);
    setSubmitError(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const runIntake = async () => {
    setAiError(null);
    setAiNotice(null);
    setAiBusy(true);
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const payload = (await response.json()) as
        | {
            ok: true;
            lines: FormLine[];
            summary?: string;
            source?: "model" | "rules";
            notice?: string;
          }
        | { ok: false; message: string; details?: string[] };

      if (!response.ok || !payload.ok) {
        setAiError(
          ("message" in payload ? payload.message : null) ??
            "The intake model did not answer. The manual form below still works.",
        );
        return;
      }

      const extracted = payload.lines.map(toFormLine);
      setLines(extracted);
      setAiNotice({
        summary: payload.notice ?? payload.summary,
        count: extracted.reduce((total, line) => total + (line.inferred?.length ?? 0), 0),
        rules: payload.source === "rules",
      });
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setAiError(
        "We could not reach the intake service. Nothing was lost — fill the numbers in below.",
      );
    } finally {
      setAiBusy(false);
    }
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines: lines.map(stripMeta) }),
      });
      const payload = (await response.json()) as
        | { ok: true; id: string }
        | { ok: false; error: string; issues?: Array<{ path: string; message: string }> };

      if (!response.ok || !payload.ok) {
        const issue = "issues" in payload ? payload.issues?.[0] : undefined;
        setSubmitError(issue ? `${issue.message}` : "error" in payload ? payload.error : "Something went wrong.");
        return;
      }
      router.push(`/r/${payload.id}`);
    } catch {
      setSubmitError("We could not calculate the report. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="tool" className="scroll-mt-20">
      <div className="panel overflow-hidden">
        {/* ── Plain-English intake ─────────────────────────────────────── */}
        <div className="border-b border-line/80 bg-panel-2/40 p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight">
              Start with a sentence
            </h2>
            <button
              type="button"
              onClick={() => {
                const next = !aiVisible;
                setAiVisible(next);
                try {
                  window.localStorage.setItem(AI_PREF_KEY, next ? "on" : "off");
                } catch {
                  // ignore
                }
              }}
              className="text-xs text-faint underline decoration-dotted underline-offset-4 hover:text-muted"
              aria-pressed={!aiVisible}
            >
              {aiVisible ? "Hide AI intake" : "Show AI intake"}
            </button>
          </div>

          {aiVisible ? (
            <>
              <label htmlFor="ai-description" className="sr-only">
                Describe your LLM workload in your own words
              </label>
              <textarea
                id="ai-description"
                value={description}
                onChange={(event) => setDescription(event.target.value.slice(0, 1200))}
                rows={3}
                maxLength={1200}
                placeholder="We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
                className="field resize-y !text-[15px] leading-relaxed"
                aria-describedby="ai-help"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <p id="ai-help" className="text-xs text-faint">
                  A small model only extracts these fields, never prices. No model
                  configured? A labelled rule-based fallback does the same job.
                </p>
                <button
                  type="button"
                  className="btn btn-ghost !py-1.5 text-[13px]"
                  onClick={runIntake}
                  disabled={aiBusy || description.trim().length < 15}
                >
                  {aiBusy ? "Reading…" : "Extract the fields"}
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {AI_EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => setDescription(example)}
                    className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-lime/40 hover:text-text"
                  >
                    {example.length > 52 ? `${example.slice(0, 52)}…` : example}
                  </button>
                ))}
              </div>

              {aiError && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-[13px] text-warn"
                >
                  {aiError}
                </p>
              )}
              {aiNotice && (
                <div
                  role="status"
                  className="mt-3 rounded-lg border border-lime/30 bg-lime/5 px-3 py-2 text-[13px] text-lime-soft"
                >
                  {aiNotice.rules && (
                    <p className="mb-1 text-[11px] uppercase tracking-wide text-warn">
                      Rule-based fallback · no model used
                    </p>
                  )}
                  <p>
                    {aiNotice.summary ?? "We read your description."}{" "}
                    {aiNotice.count > 0
                      ? `${aiNotice.count} ${aiNotice.count === 1 ? "value was" : "values were"} filled in from your wording — check the highlighted fields before calculating.`
                      : "Everything matched what you wrote."}
                  </p>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted">
              AI intake is off. The manual form below is the whole product — the AI only
              saves you typing.
            </p>
          )}
        </div>

        {/* ── Manual lines ─────────────────────────────────────────────── */}
        <form onSubmit={submit}>
          <div ref={formRef} className="scroll-mt-20 p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold tracking-tight">Your workload</h2>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-faint">Load an example:</span>
                {PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className="rounded-full border border-line px-2.5 py-1 text-muted transition-colors hover:border-lime/40 hover:text-text"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {inferredCount > 0 && (
              <p className="mb-4 rounded-lg border border-lime/25 bg-lime/5 px-3 py-2 text-[13px] text-lime-soft">
                {inferredCount} highlighted {inferredCount === 1 ? "value was" : "values were"}{" "}
                inferred from your description. Nothing is calculated until you press the
                button below.
              </p>
            )}

            <div className="space-y-4">
              {lines.map((line, index) => (
                <LineEditor
                  key={line.id}
                  line={line}
                  index={index}
                  canRemove={lines.length > 1}
                  onChange={(patch) => update(line.id, patch)}
                  onRemove={() => removeLine(line.id)}
                  onEditField={(field) => clearInferred(line.id, field)}
                />
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={addLine}
                disabled={lines.length >= 12}
                className="btn btn-ghost !py-1.5 text-[13px]"
              >
                + Add another line
              </button>
              <button
                type="button"
                onClick={reset}
                className="text-xs text-faint underline decoration-dotted underline-offset-4 hover:text-muted"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line/80 bg-panel-2/40 px-5 py-4 sm:px-6">
            <p className="max-w-sm text-xs leading-relaxed text-faint">
              Estimates are fine. Prices are official list prices checked 12 Dec 2026.
            </p>
            <div className="flex items-center gap-3">
              {submitError && (
                <p role="alert" className="text-[13px] text-bad">
                  {submitError}
                </p>
              )}
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? "Crunching…" : "Show me the savings"}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

interface LineEditorProps {
  line: FormLine;
  index: number;
  canRemove: boolean;
  onChange: (patch: Partial<FormLine>) => void;
  onRemove: () => void;
  onEditField: (field: string) => void;
}

function LineEditor({ line, index, canRemove, onChange, onRemove, onEditField }: LineEditorProps) {
  const models = MODELS.filter((model) => model.provider === line.provider);
  const isInferred = (field: string) => Boolean(line.inferred?.includes(field));

  return (
    <fieldset className="rounded-xl border border-line bg-ink-2/60 p-4">
      <legend className="sr-only">Workload line {index + 1}</legend>

      <div className="mb-3 flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-md border border-line bg-panel-2 text-[11px] text-faint num">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <label htmlFor={`label-${line.id}`} className="sr-only">
            Line name
          </label>
          <input
            id={`label-${line.id}`}
            className={cn("field !border-transparent !bg-transparent !px-1 font-medium", isInferred("label") && "!border-b-lime/50")}
            value={line.label}
            maxLength={80}
            required
            onChange={(event) => {
              onChange({ label: event.target.value });
              onEditField("label");
            }}
          />
        </div>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="rounded-md px-2 py-1 text-xs text-faint hover:bg-panel-2 hover:text-bad"
            aria-label={`Remove ${line.label}`}
          >
            Remove
          </button>
        )}
      </div>

      {line.resolvedNote && (
        <p className="mb-3 rounded-md bg-warn/10 px-2.5 py-1.5 text-[11px] text-warn">
          {line.resolvedNote}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Field label="Provider" htmlFor={`provider-${line.id}`} inferred={isInferred("provider")}>
          <select
            id={`provider-${line.id}`}
            className="field"
            value={line.provider}
            onChange={(event) => {
              const provider = event.target.value as ProviderId;
              onChange({ provider, modelId: DEFAULT_MODEL_BY_PROVIDER[provider] });
              onEditField("provider");
              onEditField("modelId");
            }}
          >
            {(Object.keys(PROVIDERS) as ProviderId[]).map((provider) => (
              <option key={provider} value={provider}>
                {PROVIDERS[provider].label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Model" htmlFor={`model-${line.id}`} inferred={isInferred("modelId")} className="col-span-1 md:col-span-2">
          <select
            id={`model-${line.id}`}
            className="field"
            value={line.modelId}
            onChange={(event) => {
              onChange({ modelId: event.target.value });
              onEditField("modelId");
            }}
          >
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} · ${model.prices.inputPerM}/${model.prices.outputPerM}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Requests / month" htmlFor={`req-${line.id}`} inferred={isInferred("requestsPerMonth")}>
          <input
            id={`req-${line.id}`}
            type="number"
            inputMode="numeric"
            className="field num"
            min={1}
            max={1_000_000_000}
            step={100}
            required
            value={line.requestsPerMonth}
            onChange={(event) => {
              onChange({ requestsPerMonth: Number(event.target.value) || 0 });
              onEditField("requestsPerMonth");
            }}
          />
        </Field>

        <Field label="Input tokens / request" htmlFor={`in-${line.id}`} inferred={isInferred("inputTokens")}>
          <input
            id={`in-${line.id}`}
            type="number"
            inputMode="numeric"
            className="field num"
            min={1}
            max={200_000}
            step={50}
            required
            value={line.inputTokens}
            onChange={(event) => {
              onChange({ inputTokens: Number(event.target.value) || 0 });
              onEditField("inputTokens");
            }}
          />
        </Field>

        <Field label="Output tokens / request" htmlFor={`out-${line.id}`} inferred={isInferred("outputTokens")}>
          <input
            id={`out-${line.id}`}
            type="number"
            inputMode="numeric"
            className="field num"
            min={0}
            max={200_000}
            step={50}
            required
            value={line.outputTokens}
            onChange={(event) => {
              onChange({ outputTokens: Number(event.target.value) || 0 });
              onEditField("outputTokens");
            }}
          />
        </Field>

        <Field label="Task" htmlFor={`task-${line.id}`} inferred={isInferred("task")}>
          <select
            id={`task-${line.id}`}
            className="field"
            value={line.task}
            onChange={(event) => {
              onChange({ task: event.target.value as TaskType });
              onEditField("task");
            }}
          >
            {TASK_TYPES.map((task) => (
              <option key={task} value={task}>
                {TASK_LABELS[task]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Quality bar" htmlFor={`quality-${line.id}`} inferred={isInferred("quality")}>
          <select
            id={`quality-${line.id}`}
            className="field"
            value={line.quality}
            onChange={(event) => {
              onChange({ quality: event.target.value as QualityRequirement });
              onEditField("quality");
            }}
          >
            {QUALITY_REQUIREMENTS.map((quality) => (
              <option key={quality} value={quality}>
                {QUALITY_LABELS[quality]}
              </option>
            ))}
          </select>
        </Field>

        <PercentField
          id={`cache-${line.id}`}
          label="Repeated prefix"
          hint="system prompt or shared context"
          value={line.cacheablePrefixPct}
          inferred={isInferred("cacheablePrefixPct")}
          onChange={(value) => {
            onChange({ cacheablePrefixPct: value });
            onEditField("cacheablePrefixPct");
          }}
        />

        <PercentField
          id={`batch-${line.id}`}
          label="Can wait 24h"
          hint="batch or off-peak pricing"
          value={line.batchablePct}
          inferred={isInferred("batchablePct")}
          onChange={(value) => {
            onChange({ batchablePct: value });
            onEditField("batchablePct");
          }}
        />

        <LineCost line={line} model={MODELS.find((m) => m.id === line.modelId)} />
      </div>
    </fieldset>
  );
}

function LineCost({ line, model }: { line: FormLine; model?: Model }) {
  if (!model) return null;
  const monthly = standardCost(model, stripMeta(line));
  return (
    <div className="col-span-2 flex flex-col justify-end rounded-lg border border-line/70 bg-panel/30 px-3 py-2">
      <p className="label">At list price today</p>
      <p className="num mt-0.5 text-lg font-semibold">
        {usd(monthly)}
        <span className="text-[11px] font-normal text-faint"> /month</span>
      </p>
      <p className="mt-0.5 text-[10px] leading-snug text-faint">
        {model.name} · no caching, batch or routing yet
      </p>
    </div>
  );
}

function Field({ label,
  htmlFor,
  inferred,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  inferred?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-center gap-1.5">
        <label htmlFor={htmlFor} className="label">
          {label}
        </label>
        {inferred && <InferredDot />}
      </div>
      {children}
    </div>
  );
}

function InferredDot() {
  return (
    <span
      className="inline-block h-1.5 w-1.5 rounded-full bg-lime"
      title="Inferred from your description"
    >
      <span className="sr-only">(inferred)</span>
    </span>
  );
}

function PercentField({
  id,
  label,
  hint,
  value,
  inferred,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: number;
  inferred?: boolean;
  onChange: (value: number) => void;
}) {
  const rounded = Math.round(value);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1.5">
          <label htmlFor={id} className="label">
            {label}
          </label>
          {inferred && <InferredDot />}
        </div>
        <output htmlFor={id} className="num text-[11px] text-muted">
          {rounded}%
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="range mt-2"
        style={{
          background: `linear-gradient(to right, var(--color-lime) ${rounded}%, #232731 ${rounded}%)`,
        }}
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="mt-1 text-[10px] text-faint">
        {hint}
      </p>
    </div>
  );
}
