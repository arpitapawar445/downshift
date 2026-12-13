import { ImageResponse } from "next/og";
import { computeReport } from "@/lib/engine/compute";
import { PRESETS } from "@/lib/presets";
import { usd, pct } from "@/lib/format";
import { OgTemplate } from "@/lib/og";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Downshift worked example";

export default function ExampleImage() {
  const totals = computeReport({ lines: PRESETS[0]!.lines }).totals;
  return new ImageResponse(
    <OgTemplate
      number={usd(totals.savingMonthly)}
      caption={`${pct(totals.savingPct)} less LLM spend on a real support workload`}
      highlight={totals.savingMonthly >= 1}
    />,
    size,
  );
}
