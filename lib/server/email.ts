import { usd } from "@/lib/format";

export type EmailStatus = "sent" | "skipped" | "failed";

interface ReportEmail {
  to: string;
  reportUrl: string;
  savingsMonthly: number;
  baselineMonthly: number;
}

/**
 * Resend over plain fetch — one HTTP call, no SDK, no cold-start weight.
 * If the key is missing we return "skipped" and the lead is still stored, so
 * the product works end-to-end without an email provider.
 */
export async function sendReportEmail(input: ReportEmail): Promise<EmailStatus> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info("[email] RESEND_API_KEY not set — lead stored, email skipped");
    return "skipped";
  }

  const from = process.env.EMAIL_FROM ?? "Downshift <reports@downshift.app>";
  const saving = usd(input.savingsMonthly);
  const html = `
  <div style="font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0b0d11;color:#e7e9ee">
    <p style="letter-spacing:.14em;font-size:11px;text-transform:uppercase;color:#8b93a7;margin:0 0 24px">downshift</p>
    <h1 style="font-size:28px;line-height:1.2;margin:0 0 12px;color:#ffffff">Your report is saved</h1>
    <p style="font-size:15px;line-height:1.6;color:#aab1c2;margin:0 0 24px">
      Your workload currently costs <strong style="color:#fff">${usd(
        input.baselineMonthly,
      )}/month</strong>. We found <strong style="color:#c8f751">${saving}/month</strong> of defensible savings.
    </p>
    <a href="${input.reportUrl}" style="display:inline-block;background:#c8f751;color:#0b0d11;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:999px">Open the report</a>
    <p style="font-size:12px;line-height:1.6;color:#6f778a;margin:28px 0 0">
      Prices are list prices checked 2026-12-12. Savings are modelled, not guaranteed.
      Reply to this email if you want us to walk your real invoice.
    </p>
  </div>`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: `Your LLM cost report: ${saving}/month of savings`,
        html,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      console.error("[email] resend rejected the send", response.status);
      return "failed";
    }
    return "sent";
  } catch (error) {
    console.error("[email] send failed", error);
    return "failed";
  }
}
