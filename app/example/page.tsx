import type { Metadata } from "next";
import { ResultsView } from "@/components/results-view";
import { computeReport } from "@/lib/engine/compute";
import { PRESETS } from "@/lib/presets";
import { SITE } from "@/lib/site";
import { usd } from "@/lib/format";

const preset = PRESETS[0]!;
const report = computeReport({ lines: preset.lines });

export const metadata: Metadata = {
  title: `Worked example: ${usd(report.totals.savingMonthly)}/month of LLM savings`,
  description:
    "A live, worked example of the Downshift report: a 40k/month support bot plus a nightly 200k-ticket tagging job.",
  alternates: { canonical: `${SITE.url}/example` },
  openGraph: {
    title: `Worked example: ${usd(report.totals.savingMonthly)}/month of LLM savings`,
    description:
      "A live, worked example of the Downshift report: a support bot plus a nightly tagging job.",
    url: `${SITE.url}/example`,
    type: "article",
  },
  twitter: { card: "summary_large_image" },
};

export default function ExamplePage() {
  return (
    <ResultsView
      report={report}
      isExample
      publicUrl={`${SITE.url}/example`}
    />
  );
}
