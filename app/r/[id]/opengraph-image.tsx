import { ImageResponse } from "next/og";
import { getStore } from "@/lib/server/store";
import { usd, pct } from "@/lib/format";
import { OgTemplate } from "@/lib/og";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Downshift LLM cost report";

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const stored = await getStore().getReport(id).catch(() => null);
  const totals = stored?.report.totals;

  const big = Boolean(totals && totals.savingMonthly >= 1);
  const number = totals && big ? usd(totals.savingMonthly) : "$0";
  const caption =
    totals && big
      ? `${pct(totals.savingPct)} less LLM spend, found in one pass`
      : "Already running lean on LLM spend";

  return new ImageResponse(
    <OgTemplate number={number} caption={caption} highlight={big} />,
    size,
  );
}
