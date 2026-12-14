# Unit economics

Downshift is free. The business behind it is Meterline selling committed model
capacity, so the unit is not "report" — it is "account that shifts spend onto
Meterline capacity". The free tool is a customer-acquisition cost, and a cheap
one: pricing a report costs about four hundredths of a cent.

## What a report costs us

| Cost | Per report | Note |
| --- | --- | --- |
| LLM intake (optional) | $0.0004 | ~2.2k tokens on a small model at $0.10/$0.50 per 1M |
| Server + DB | ~$0.0002 | $40/month for hosting and Postgres against ~150k reports |
| **Total** | **≈ $0.0016** | |

A user who never touches the AI costs us essentially nothing. That is why the
manual form is a first-class path, and why the daily cap is $5 rather than a
forecast: it is insurance against a loop, not a budget line.

At 10,000 reports a month the infrastructure bill is about $60. If 2% of those
become conversations and a quarter of those become accounts, we acquire ~50
accounts for $60 of tooling — the real cost is content and outbound, not compute.

## What an account is worth

Take a customer who spends **$20k/month** on model APIs and moves a third of it
($6.7k) onto Meterline capacity. Meterline buys capacity at roughly a 28%
discount to list and passes 20% through, so gross margin is ~8 points:

- Revenue: $5,360/month (the 20%-off price on $6.7k of list spend)
- Cost of capacity: $4,824
- **Gross profit: ~$536/month** (10% of revenue)
- Annualised: ~$6,400

The second product is the **quality check**: 200 real requests graded against the
recommended cheaper model, sold at $1,500. Cost is ~$30 of tokens plus three
hours of an engineer (~$450 loaded) — call it $480. **Margin ≈ $1,020 (68%).**
It is also the thing that makes the capacity sale safe: a customer who has seen a
97% pass rate is a customer who will actually switch.

## Acquisition

Blended CAC in the first 90 days, assuming content plus outbound plus partner
fees:

| Channel | Cost | Accounts | CAC |
| --- | --- | --- | --- |
| Technical content + free tool | $2,000 (writing time) | 4 | $500 |
| Outbound (40 reports/week) | $3,000 (time) | 3 | $1,000 |
| Partners (20% referral) | $1,200 (fee) | 2 | $600 |

Blended CAC ≈ **$850**. At $536 of gross profit per month, payback is **1.6
months** — but only for accounts that shift a third of a $20k bill. At a $3k bill
the same maths gives $80/month of gross profit and an 11-month payback, which is
why the sales motion should stop at $1k/month of *savings* and hand smaller
accounts to price alerts.

## Sensitivity

| Variable | Base | Downside | Effect on payback |
| --- | --- | --- | --- |
| Customer spend | $20k/mo | $8k/mo | 1.6 → 4 months |
| Share shifted to capacity | 33% | 15% | 1.6 → 3.5 months |
| Meterline capacity cost | 72% of list | 76% of list | margin 10% → 5%, payback doubles |
| Churn | 2%/month | 5%/month | LTV $26k → $10k |
| Report → call | 2% | 0.5% | CAC triples |

The two variables that matter are **shifted share** and **capacity cost**. The
first is a product problem; the second is a purchasing problem. Everything else
is noise at this stage.

## What must be true

1. **The average paying account shifts at least $5k/month of list spend.** Below
   that, the sales cost exceeds the margin and the free tool should route to
   self-serve price alerts.
2. **Capacity can be bought below ~75% of list at the volumes we commit to.**
   Above that, the 20% pass-through has no margin.
3. **The quality check converts.** It is the margin product *and* the risk
   reducer; if customers will not pay for evidence, they will not switch either.
4. **The free tool stays free of tracking and login.** The moment it costs
   attention to use, the sharing loop that produces cheap CAC stops.
5. **Churn stays under 3%/month.** Committed capacity is sticky by contract, but
   only while the customer's traffic grows; a customer who cuts usage is a
   renegotiation, not a churn.

The uncomfortable number is the 10% gross margin on capacity. That is a
distribution business, not a software business, and it only works if the free
tool keeps acquisition costs near zero. The quality check is what turns a thin
margin into a real one.
