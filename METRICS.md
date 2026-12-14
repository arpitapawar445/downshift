# Metrics

The funnel is short, so the metrics are few. Everything is server-side and
aggregate; there is no client analytics script, because the product promises no
tracking and a third-party tag would break both that promise and the Lighthouse
score.

## The funnel

| Step | Definition | Target (first 90 days) |
| --- | --- | --- |
| Visits | Sessions on `/` | 8,000/month |
| Reports created | `POST /api/reports` 200 | 1,200 (15% of visits) |
| Intake used | `POST /api/intake` 200 | 45% of reports |
| Share link copied/shared | Client event or a report viewed from a different referrer | 20% of reports |
| Viewed by a second person | A report viewed by ≥2 distinct hashed IPs | 35% of shared reports |
| Email captured | `POST /api/leads` with `intent=report` | 18% of reports |
| Big-savings report | `savingMonthly ≥ $1,000` | 12% of reports |
| Meterline conversation | Lead with `intent=call` or reply | 4% of big-savings reports |
| Paid quality check | Invoice | 25% of conversations |
| Capacity account | Contract | 30% of quality checks |

The two numbers that decide whether this works are **reports per visit** (is the
tool obvious enough to try?) and **big-savings → conversation** (is the number
credible enough to act on?). Everything upstream is content; everything
downstream is sales.

## Leading indicators

- **Median time to first report.** If it exceeds 90 seconds, the form is too
  long. Track p50 and p90 from page view to `POST /api/reports`.
- **Intake failure rate.** A rise means the prompt or the provider changed.
  Broken down by reason (`timeout`, `schema`, `budget`), because "budget" is a
  deliberate state and "schema" is a bug.
- **Inferred-field edit rate.** The share of highlighted fields a user changes
  before submitting. High values in one field (say `inputTokens`) mean the
  prompt's medians are wrong for that task, which is a prompt fix, not a UI fix.
- **Report assumptions opened.** If almost nobody expands "Assumptions behind
  these numbers", either the summary is sufficient or the section is hidden too
  well — worth one experiment, not a redesign.

## Quality guardrails

- **Lighthouse mobile on every deploy:** Performance ≥ 85, Accessibility ≥ 90,
  Best Practices ≥ 90. Current: 89–94 / 100 / 100.
- **Zero reports with a lever sum that does not equal the total saving.** The
  invariant is tested in CI, and a production assertion would page someone if it
  ever failed on live data.
- **LLM spend per day** from `llm_usage`, with an alert at 80% of the cap. Hitting
  the cap is not an incident; hitting it before noon is.
- **Email failure rate** (`email_status = failed`). Leads are still stored, but a
  spike means a provider or domain problem.

## What I would not measure

- **Page views per session.** A cost tool should be used once, well, and then
  either shared or forgotten. Optimising for return visits would push the product
  toward a dashboard nobody asked for.
- **Any per-user identifier.** Reports have ids; people do not. Cohorts are
  aggregate, which limits analysis and is the correct trade for the promise on
  the landing page.
