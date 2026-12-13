import { NextResponse } from "next/server";
import { computeReport } from "@/lib/engine/compute";
import { parseWorkload } from "@/lib/engine/schema";
import { clientIp, hashIp } from "@/lib/server/ids";
import { getStore } from "@/lib/server/store";
import { LIMITS, enforceLimit } from "@/lib/server/guard";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 96_000) {
    return NextResponse.json(
      { ok: false, error: "Payload too large" },
      { status: 413 },
    );
  }

  const ipHash = hashIp(clientIp(request.headers));
  const limit = await enforceLimit(LIMITS.reports, ipHash);
  if (!limit.ok) {
    return NextResponse.json(
      {
        ok: false,
        error:
          limit.scope === "hour"
            ? "That is a lot of reports in one hour. Try again shortly."
            : "Daily report limit reached. Come back tomorrow, or reply to any email from us.",
      },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = parseWorkload(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { ok: false, error: "Check the highlighted fields", issues: parsed.errors },
      { status: 422 },
    );
  }

  const report = computeReport(parsed.data);
  const id = await getStore().createReport(parsed.data, report);

  return NextResponse.json({ ok: true, id, report });
}
