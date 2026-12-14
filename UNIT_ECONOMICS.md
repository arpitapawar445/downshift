# Unit economics

Downshift is free. The business behind it is Meterline selling committed model
capacity, so the unit is not "report" — it is an account that shifts real spend
onto Meterline capacity. The free tool is acquisition, and a cheap one: a report
costs about $0.0016 (mostly the optional intake call and email).

## What a converted customer is worth

Assumptions: the customer spends **$20k/month** on model APIs, moves a third of
it ($6.7k at list) onto Meterline, which buys capacity at roughly 28% below list
and passes 20% through.

- Revenue: **$5,360/month** (list price less 20%)
- Cost of capacity: **$4,824**
- Gross profit: **$536/month**, or $6,432/year — about 10% of revenue
- Account ARR: **$64,320**

The margin is thin because this is distribution, not software. The quality check
is the second product: 200 real requests graded against the cheaper model, sold
at $1,500, costing ~$480 in tokens and engineer time. **68% margin**, and it is
what makes the capacity switch safe.

## CAC by channel

| Channel | Cost to run | Accounts | CAC |
| --- | --- | --- | --- |
| Technical content + free tool | $2,000 (writing time) | 4 | $500 |
| Outbound, 60 pre-filled reports | $3,000 (time) | 3 | $1,000 |
| Partners (20% referral) | $1,200 | 2 | $600 |
| **Blended** | **$6,200** | **9** | **$689** |

At $536 of gross profit, payback is **1.3 months**. With 3% monthly churn, LTV is
$17,900, so LTV:CAC is about 26:1 — but only for accounts that shift a third of a
$20k bill. A $3k/month customer yields $80 of gross profit and an 8.6-month
payback, which is why the sales motion should stop at $1k/month of savings.

## The conversion rates this needs

Start from the funnel target of **1,200 reports/month**:

- 12% are big savings (≥$1k/month): **144 reports**
- 15% of those book a call: **21.6 calls**
- 5% of calls become capacity customers: **1.08 customers/month**

That is an end-to-end rate of **0.09% — one customer per 1,100 reports**. At 21.6
calls, a 10% quality-check take rate adds ~$2,200/month of services contribution,
which pays the channel costs before any capacity is sold.

Break-even is forgiving: with $536 of monthly gross profit and $689 CAC, a
customer is profitable after 1.3 months, so any close rate above ~1% of calls
works. Below 0.5%, the cost per acquired account rises roughly tenfold and
payback passes a year. That is the number to watch, not traffic.

## $1M ARR in 18 months

At $64,320 of ARR per account, $1M needs **16 accounts** — about 0.9 per month.
At 1,200 reports/month and a 0.09% close rate, the funnel yields 1.08/month, or
19 accounts in 18 months: $1.22M ARR. The plan has roughly 20% headroom, which is
thin. If reports settle at 600/month, the close rate or the average shifted spend
has to double; if they reach 2,000/month, the target is comfortable.

Services revenue is not in that number, deliberately. Quality checks fund the
motion and de-risk the switch; they are not the compounding asset.

## What must be true

1. **The average paying account shifts at least $5k/month of list spend.** Below
   that, CAC eats the margin and the report should route to self-serve alerts.
2. **Capacity can be bought below ~75% of list** at the volumes committed. Above
   that, the 20% pass-through has no margin.
3. **1,200 reports/month by month six.** Content plus partners, not paid ads.
4. **At least 5% of calls close, and 15% of big-savings reports book one.**
5. **Churn stays under 3%/month.** Committed capacity is sticky by contract, but
   only while traffic grows; a customer who cuts usage is a renegotiation.

The two variables that matter are shifted share and capacity cost. Everything
else is noise at this stage.
