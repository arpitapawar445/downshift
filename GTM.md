# Go-to-market

## Who this is for

The first customer is not "anyone using LLMs". It is a specific person: an
engineering lead or CTO at a 10–150 person SaaS company, spending **$3k–$50k a
month** on model APIs, with at least one user-facing AI feature in production and
a finance team that has started asking questions. They have already turned on the
obvious levers (a smaller model for classification, maybe caching) and the bill is
still growing faster than revenue.

The second customer is a fractional CTO or platform consultant who is asked "what
should we do about our AI spend?" monthly and currently answers with a
spreadsheet. Downshift gives them a branded artifact and a defensible method.

I do not target hobbyists with a $40 bill (the report sends them away) or
frontier-lab-scale customers (enterprise contracts, not list prices).

## The wedge

A free, no-login, 60-second report with a shareable URL. The URL is the growth
loop: it lands in a Slack channel where three more engineers see the numbers,
and the OG card is designed to be readable at message-preview size. The report
does not require an email, because gating the artifact kills the sharing that
makes it worth building.

The differentiator is *honesty*, and it is also the marketing: every report
prints its assumptions, every price has a source, and when there is no saving
the product says so. Where every vendor claims 80% savings, "we will tell you
when it is not worth it" is the only credible claim.

## Channels, in order

1. **Technical content that is a tool, not a post.** "Your batch discount is
   double-counted" or "the cache write premium nobody models", with the
   calculator embedded. Post in Hacker News and r/LLMDevs; 20 reports from one
   good thread beats virality.
2. **Direct outbound to a narrow list.** Companies with a public AI feature, a
   recent round and an ML job post. Not "book a demo" — a report generated from
   their public product description, with the three assumptions that would
   change the answer. 20 a week.
3. **Partners already asked the question.** Fractional CTOs, dev shops and AI
   consultancies get a white-label report and a referral fee; we get
   distribution and real workloads.
4. **Meterline's pipeline.** A big saving shows the capacity CTA; a small one
   shows price alerts. No call for a $12/month opportunity.
5. **Price-change alerts.** Collect the email on every report and email when a
   model they use changes price — retention that needs no new workload.

## Positioning

> Your LLM bill is probably 3× too high. Find out in 60 seconds — and see which
> cheaper model is actually good enough, not just cheaper.

A spreadsheet is slower and has no price maintenance; a provider's own
calculator only compares its own models; observability shows spend after the
fact but recommends nothing. Downshift is model-agnostic, current, and prints
its working.

## Pricing (for the Meterline product, not the free tool)

The calculator is free forever. Revenue comes from committed capacity and a paid
"quality check" ($500–$2,000 per workload): 200 real requests graded against a
cheaper model, with a pass rate and a go/no-go. That is the natural upsell
because it resolves the doubt the free report creates. Charging for the report
itself would kill distribution.

## First 90 days

- **Weeks 1–2:** launch, 3 technical posts, 40 direct reports. Instrument every
  step (see `METRICS.md`).
- **Weeks 3–6:** 10 conversations, 3 paid quality checks, and an anonymised
  benchmark: "we tested 5 cheaper models on 1,000 support tickets".
- **Weeks 7–12:** productise the quality check, add invoice reconciliation,
  start the price-alert list. Target: 5 paying accounts and a repeatable
  outbound script.

## Risks

Providers may make this unnecessary — automatic routing and cheaper default
models shrink the gap. The counter is that the gap is structural: someone is
always paying frontier prices for mid-tier work, and the decision gets harder as
the model count grows. The bigger risk is trust: one wrong price and the tool is
dismissed. That is why every catalog row has a date and a URL, and why the tests
treat the catalog and the schema as one contract.
