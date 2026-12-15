import { NextResponse } from "next/server";
import { extractWorkload, llmConfigured } from "@/lib/intake/client";
import { parseWithRules } from "@/lib/intake/heuristic";
import { clientIp, hashIp } from "@/lib/server/ids";
import { LIMITS, enforceLimit } from "@/lib/server/guard";
import { getStore } from "@/lib/server/store";

export const runtime = "nodejs";

const MAX_DESCRIPTION = 1200;
const DAILY_CAP_USD = Number(process.env.DAILY_LLM_CAP_USD ?? 5);

export async function POST(request: Request) {
  let body: { description?: unknown };
  try {
    body = (await request.json()) as { description?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, reason: "bad_request", message: "Invalid JSON" },
      { status: 400 },
    );
  }

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (description.length < 15) {
    return NextResponse.json(
      {
        ok: false,
        reason: "bad_request",
        message: "Add a little more detail — a model, a volume, or what the work is.",
      },
      { status: 400 },
    );
  }
  if (description.length > MAX_DESCRIPTION) {
    return NextResponse.json(
      {
        ok: false,
        reason: "bad_request",
        message: `Keep it under ${MAX_DESCRIPTION} characters. The form below takes the rest.`,
      },
      { status: 400 },
    );
  }

  const ipHash = hashIp(clientIp(request.headers));
  const limit = await enforceLimit(LIMITS.intake, ipHash);
  if (!limit.ok) {
    return NextResponse.json(
      {
        ok: false,
        reason: "rate_limited",
        message:
          limit.scope === "hour"
            ? "You have used the plain-English intake 6 times this hour. The manual form is unlimited."
            : "Daily intake limit reached. The manual form is unlimited.",
      },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    );
  }

  // No key configured: the same paragraph is still parsed, just by rules
  // instead of a model. The response says which one so the UI can be honest.
  if (!llmConfigured()) {
    const ruled = parseWithRules(description);
    if (!ruled.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: "not_configured",
          message: `${ruled.message} This deployment has no model key, so the manual form below is the way in.`,
        },
        { status: 503 },
      );
    }
    return NextResponse.json({
      ok: true,
      source: "rules",
      lines: ruled.lines,
      summary: ruled.summary,
      meta: { model: "rules-v1", latencyMs: 0, costUsd: 0 },
    });
  }

  // Hard daily ceiling on our own model spend. Checked before the call, and
  // written after it, so the worst case is one request over the cap.
  const store = getStore();
  const spentToday = await store.todayLlmSpendUsd();
  if (spentToday >= DAILY_CAP_USD) {
    return NextResponse.json(
      {
        ok: false,
        reason: "budget",
        message:
          "The shared AI budget for today is spent. This is deliberate — it caps what an abusive visitor can cost us. Everything below still works.",
      },
      { status: 429 },
    );
  }

  const outcome = await extractWorkload(description);
  if (outcome.meta) {
    await store.recordLlmUsage({
      inputTokens: outcome.meta.inputTokens,
      outputTokens: outcome.meta.outputTokens,
      costUsd: outcome.meta.costUsd,
    });
  }

  if (outcome.ok) {
    return NextResponse.json({
      ok: true,
      source: "model",
      lines: outcome.lines,
      summary: outcome.summary,
      meta: {
        model: outcome.meta.model,
        latencyMs: outcome.meta.latencyMs,
        costUsd: Number(outcome.meta.costUsd.toFixed(6)),
      },
    });
  }

  // The model failed. A rule-based pass costs nothing and keeps the feature
  // usable, so try it before showing the error.
  const ruled = parseWithRules(description);
  if (ruled.ok) {
    return NextResponse.json({
      ok: true,
      source: "rules",
      lines: ruled.lines,
      summary: ruled.summary,
      notice: `The model did not answer (${outcome.reason}), so these fields came from a rule-based parser. Check every highlighted value.`,
      meta: { model: "rules-v1", latencyMs: 0, costUsd: 0 },
    });
  }

  const status =
    outcome.reason === "schema" || outcome.reason === "insufficient_detail"
      ? 422
      : 503;
  return NextResponse.json(
    {
      ok: false,
      reason: outcome.reason,
      message: outcome.message,
      details: outcome.details,
    },
    { status },
  );
}
