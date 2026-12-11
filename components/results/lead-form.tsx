"use client";

import { useState } from "react";
import { usd } from "@/lib/format";

const BANDS = [
  { value: "under_1k", label: "Under $1k / mo" },
  { value: "1k_10k", label: "$1k – $10k / mo" },
  { value: "10k_50k", label: "$10k – $50k / mo" },
  { value: "50k_plus", label: "$50k+ / mo" },
  { value: "not_sure", label: "Not sure" },
];

type Status = "idle" | "sending" | "done" | "error";

export function LeadForm({
  reportId,
  variant,
  savingMonthly,
}: {
  reportId: string;
  variant: "report" | "price_alerts";
  savingMonthly: number;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{
    reportUrl: string;
    emailConfigured: boolean;
    emailStatus: string;
  } | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage(null);
    const data = new FormData(event.currentTarget);
    const body = {
      reportId,
      email: String(data.get("email") ?? ""),
      company: String(data.get("company") ?? ""),
      role: String(data.get("role") ?? ""),
      spendBand: String(data.get("spendBand") ?? "") || undefined,
      website: String(data.get("website") ?? ""),
      intent: variant,
    };

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as
        | {
            ok: true;
            reportUrl: string;
            emailConfigured: boolean;
            emailStatus: string;
          }
        | { ok: false; error: string };

      if (!response.ok || !payload.ok) {
        setStatus("error");
        setMessage("error" in payload ? payload.error : "Something went wrong.");
        return;
      }

      setResult(payload);
      setStatus("done");
    } catch {
      setStatus("error");
      setMessage("We could not save that. Try again in a moment.");
    }
  }

  if (status === "done" && result) {
    return (
      <div role="status" className="p-5 sm:p-6">
        <p className="text-[11px] uppercase tracking-[0.12em] text-lime">Saved</p>
        <h3 className="mt-1 text-lg font-semibold">
          {result.emailStatus === "sent"
            ? "Check your inbox"
            : "Your report is saved"}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {result.emailStatus === "sent"
            ? `We sent the link to your inbox. It will keep working even if prices change.`
            : "Email delivery is not configured on this deployment, so copy the link below instead."}
        </p>
        <div className="mt-3 flex items-center gap-2">
          <input
            readOnly
            value={result.reportUrl}
            aria-label="Your report link"
            className="field num !text-[12px]"
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-5 sm:p-6">
      <p className="text-[11px] uppercase tracking-[0.12em] text-lime">
        {variant === "report" ? "Save this report" : "Price alerts"}
      </p>
      <h3 className="mt-1 text-lg font-semibold tracking-tight">
        {variant === "report"
          ? savingMonthly >= 1000
            ? "Send it to myself, and loop in Meterline"
            : "Email me a copy of this report"
          : "Tell me when prices drop for this stack"}
      </h3>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
        {variant === "report"
          ? "No account, no newsletter. Your email is stored separately from the report and never appears on the shared page."
          : `You are ${usd(savingMonthly)} away from a win — mostly because your setup is already sensible. We will email you if a model you use changes price.`}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="lead-email" className="label mb-1">
            Work email
          </label>
          <input
            id="lead-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            maxLength={254}
            placeholder="you@company.com"
            className="field"
          />
        </div>
        <div>
          <label htmlFor="lead-company" className="label mb-1">
            Company <span className="normal-case tracking-normal text-faint">(optional)</span>
          </label>
          <input
            id="lead-company"
            name="company"
            type="text"
            autoComplete="organization"
            maxLength={80}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="lead-role" className="label mb-1">
            Role <span className="normal-case tracking-normal text-faint">(optional)</span>
          </label>
          <input
            id="lead-role"
            name="role"
            type="text"
            autoComplete="organization-title"
            maxLength={80}
            placeholder="Eng lead, founder…"
            className="field"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="lead-band" className="label mb-1">
            Monthly LLM spend
          </label>
          <select id="lead-band" name="spendBand" className="field" defaultValue="">
            <option value="">Prefer not to say</option>
            {BANDS.map((band) => (
              <option key={band.value} value={band.value}>
                {band.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bot trap — hidden from users and assistive tech. */}
      <div aria-hidden="true" className="absolute h-0 w-0 overflow-hidden">
        <label htmlFor="lead-website">Website</label>
        <input id="lead-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {message && (
        <p role="alert" className="mt-3 text-[13px] text-bad">
          {message}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={status === "sending"}>
          {status === "sending" ? "Saving…" : "Email me the report"}
        </button>
        <p className="text-[11px] text-faint">
          One email. Unsubscribe in one click.
        </p>
      </div>
    </form>
  );
}
