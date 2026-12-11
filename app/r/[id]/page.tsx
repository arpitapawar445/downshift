import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResultsView } from "@/components/results-view";
import { getStore } from "@/lib/server/store";
import { SITE, reportUrl } from "@/lib/site";
import { usd } from "@/lib/format";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const stored = await getStore().getReport(id).catch(() => null);
  if (!stored) {
    return { title: "Report not found" };
  }

  const saving = stored.report.totals.savingMonthly;
  const title =
    saving >= 1
      ? `${usd(saving)}/month of LLM savings found`
      : "This LLM workload is already efficient";
  const description =
    saving >= 1
      ? `${usd(stored.report.totals.baselineMonthly)}/month today, ${usd(
          stored.report.totals.optimisedMonthly,
        )}/month after downgrades, caching, batch and routing. See the working.`
      : "We checked the models, caching, batch and routing. Nothing defensible was left on the table.";

  return {
    title,
    description,
    alternates: { canonical: reportUrl(id) },
    openGraph: {
      title,
      description,
      url: reportUrl(id),
      siteName: SITE.name,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ReportPage({ params }: PageProps) {
  const { id } = await params;
  const stored = await getStore().getReport(id).catch(() => null);
  if (!stored) notFound();

  return (
    <ResultsView
      report={stored.report}
      reportId={stored.id}
      publicUrl={reportUrl(stored.id)}
    />
  );
}
