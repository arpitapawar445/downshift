import { NextResponse } from "next/server";
import { z } from "zod";
import { sendReportEmail } from "@/lib/server/email";
import { clientIp, hashIp } from "@/lib/server/ids";
import { LIMITS, enforceLimit } from "@/lib/server/guard";
import { getStore } from "@/lib/server/store";

export const runtime = "nodejs";

const SPEND_BANDS = [
  "under_1k",
  "1k_10k",
  "10k_50k",
  "50k_plus",
  "not_sure",
] as const;

const leadSchema = z.object({
  reportId: z.string().regex(/^[0-9a-hjkmnp-tv-z]{10}$/, "Unknown report"),
  email: z.string().trim().toLowerCase().email("That email does not look right").max(254),
  company: z.string().trim().max(80).optional().or(z.literal("")),
  role: z.string().trim().max(80).optional().or(z.literal("")),
  spendBand: z.enum(SPEND_BANDS).optional(),
  intent: z.enum(["report", "price_alerts", "call"]),
  // Bot trap: real users never fill this in.
  website: z.string().max(0).optional().or(z.literal("")),
});

function clean(value: string | undefined): string | undefined {
  if (!value) return undefined;
  // Strip control characters, collapse whitespace, keep it short.
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.length > 0 ? cleaned.slice(0, 80) : undefined;
}

export async function POST(request: Request) {
  const ipHash = hashIp(clientIp(request.headers));
  const limit = await enforceLimit(LIMITS.leads, ipHash);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: "Too many submissions. Try again later." },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Check your details",
      },
      { status: 422 },
    );
  }

  const input = parsed.data;

  // Honeypot: answer 200 so bots learn nothing, store nothing.
  if (input.website) {
    return NextResponse.json({ ok: true, emailStatus: "sent" });
  }

  const store = getStore();
  const report = await store.getReport(input.reportId);
  if (!report) {
    return NextResponse.json({ ok: false, error: "Report not found" }, { status: 404 });
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const reportUrl = `${site.replace(/\/+$/, "")}/r/${report.id}`;

  const emailStatus = await sendReportEmail({
    to: input.email,
    reportUrl,
    savingsMonthly: report.report.totals.savingMonthly,
    baselineMonthly: report.report.totals.baselineMonthly,
  });

  await store.saveLead(
    {
      reportId: report.id,
      email: input.email,
      company: clean(input.company),
      role: clean(input.role),
      spendBand: input.spendBand,
      intent: input.intent,
      ipHash,
    },
    emailStatus,
  );

  return NextResponse.json({
    ok: true,
    emailStatus,
    reportUrl,
    emailConfigured: Boolean(process.env.RESEND_API_KEY),
  });
}
