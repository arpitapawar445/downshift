# Metrics

## North Star

**Qualified shared reports per week**: a report with ≥$1,000/month of savings
that is opened by at least two distinct hashed IPs.

It requires both halves of the thesis to be true — the tool found real money, and
the person who found it sent it to someone else. It also fits the usage pattern:
most people touch this a few times a year, so daily active users would measure
nothing except my own visits.

## Three input metrics

| Input | Definition | Target | What it tells me |
| --- | --- | --- | --- |
| Report rate | Visits → `POST /api/reports` 200 | 15% | Whether the headline and form are clear enough to try |
| Intake usage | Share of reports started from the paragraph | 45% | Whether people trust the AI box or go straight to the fields |
| Share rate | Reports copied or opened from a second IP | 20% | Whether the artifact is good enough to pass on |

The first two are product clarity. The third is the growth loop; at a 20% share
rate and three readers per share, the tool compounds without paid acquisition.

## What I would instrument first

Four server-side events, no third-party script:

1. `report_created` with the savings band (`none` / `small` / `moderate` / `big`)
   and whether intake was used.
2. `report_viewed` with a hashed IP and a coarse referrer — never a user id.
3. `share_clicked` on the report page.
4. `lead_submitted` with its `intent` (`report` / `call` / `alerts`).

Those four produce the funnel below without a cookie banner:

| Step | Target |
| --- | --- |
| Visits | 8,000/month |
| Reports | 1,200 |
| Shared | 240 |
| Qualified shared | 90 |
| Email captured | 216 |
| Calls booked | 22 |
| Capacity customers | 1.1 |

## The number that changes direction

If **fewer than 2% of 200 consecutive big-savings reports produce a booked call**,
the report is not credible enough to act on. That is not a traffic problem: it
means the number looks too good, the assumptions are unconvincing, or the buyer
cannot verify quality. The response would be to
stop distribution work and build the eval/quality-check product so the saving is
provable on the customer's own data. I would give that signal two months.

## Guardrails

- Lighthouse mobile on every deploy: Performance ≥85, Accessibility ≥90, Best
  Practices ≥90. Current: 90 / 100 / 100.
- Zero reports where the lever sum differs from the total saving (enforced in CI;
  a production assertion would page someone).
- LLM spend per day from `llm_usage`, alert at 80% of the $5 cap. Hitting the cap
  by noon is an incident; hitting it at 11pm is a good day.
- Email failure rate (`email_status = failed`); leads are still stored, but a
  spike means a domain or provider problem.
