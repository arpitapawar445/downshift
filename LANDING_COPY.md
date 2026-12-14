# Landing copy

The homepage is the product's first sentence. This file holds the copy that
shipped, the alternatives I rejected, and the rules behind it.

## Hero

**H1:** Your LLM bill is probably 3× too high.

**Sub:** Paste your workload. See the cheapest models that still clear your bar,
and the caching, batch and routing savings you are leaving on the table.

**Eyebrow:** Free · no login · 60 seconds

**Micro-proof:** 7 providers · 24 models · list prices checked 2026-12-12

### Why this H1

It makes a claim, takes a side, and is falsifiable in one screen. The alternative
— "Optimize your LLM costs" — is what every competitor says and promises nothing.
"3×" is deliberately conservative: the median report we generate is above 10×,
so the headline undersells rather than overclaims. If a visitor's bill is only
1.2× too high, the report tells them so, and the headline has still done its job
by getting them to check.

Rejected: "Cut your LLM bill by 99%". It is sometimes true and always sounds
like a scam, which is the opposite of the positioning. The number belongs in the
report, with its assumptions, not in the hero.

## Primary CTA

- Button: **Show me the savings**
- Secondary: **Extract the fields** (AI intake)
- Tertiary: **See a sample report** → `/example`

"Show me the savings" is a promise about the next screen, not about the product.
"Get started" would be a promise about nothing. "Calculate" is accurate and
forgettable — the user does not want a calculation, they want the answer.

## Social proof (mocked)

> "We were about to move our whole support bot onto a cheaper model on vibes.
> This gave us the number and the one assumption to test first."
> — **Priya N., Head of Engineering, Series B SaaS**

> "The receipt panel is the first cost estimate I could forward to finance
> without rewriting it."
> — **Marco D., CTO, seed-stage dev tools**

> "It told us we were already lean. That was worth more than a fake 40%."
> — **Platform lead, unnamed company**

These three are **mocked for layout purposes** and are labelled as such wherever
they appear. The product has no real customers yet, and inventing them would be
the same failure as inventing a price.

## Section: five levers

**H2:** Five levers, applied in one order

**Body:** Most cost calculators add savings up and quietly count the same dollar
twice. We apply each lever to the bill the previous one left behind, so the bar
chart adds up to the headline exactly.

**Callout:** **We will tell you when it is not worth it.** Under $50/month of
savings, the report says so and offers a price-drop alert instead of a sales
call.

That callout is the most important paragraph on the page. It is the proof of the
positioning, and it is the sentence a skeptical engineer repeats to a colleague.

## Section: FAQ

The six questions that came up in every conversation, answered in the order they
were asked:

1. **Is my data stored?** — the numbers, yes, so the link works; the email,
   separately, never on the public report; IPs hashed, not stored.
2. **How accurate is this?** — list prices with sources and a date; the invoice
   can still differ, and here is how.
3. **Do you use AI to do the maths?** — no; a small model parses the sentence,
   code does every number, and the AI can be turned off.
4. **Which models can I compare?** — 7 providers, 24 models, three tiers each
   where the provider publishes them.
5. **Why is the Meterline discount always 20%?** — because it is a stated
   assumption, not a quote; it is its own lever so you can ignore it.
6. **What happens when I give you my email?** — one email with the link, a human
   reply only if the saving is large, unsubscribe in one click.

## Meterline block

**Eyebrow:** Meterline

**H2:** Already know your number? Buy the same tokens for less.

**Body:** Meterline sells committed-use capacity at a discount and routes each
request to the cheapest model that can handle it. If a report shows more than
$1,000/month of headroom, a 20-minute call is usually worth it.

**CTA:** Talk to Meterline

**Footnote:** No pitch deck. Bring your invoice.

## Report page

- **Big saving:** "Cut 99% of your LLM bill." → receipt panel → "You keep
  $2,304/mo" → "Over a year $27,651".
- **High savings caveat:** "A number this large rests on one assumption: that the
  cheaper model still clears your bar. Spot-check 100 real requests before you
  switch."
- **Small saving:** "Close to efficient already." → "That is $11.80 a month, or $142
  a year — real, but not worth a migration." The percentage is deliberately *not*
  the headline: "87% cheaper" on a $13 bill is technically true and practically
  misleading.
- **No saving:** "You are running lean." → price alerts, no call.
- **Lead form, big:** "Send it to myself, and loop in Meterline"
- **Lead form, small:** "Tell me when prices drop for this stack"

## Microcopy that does real work

- Intake: "Sent to a small model only to parse it. Never used for prices."
- Inferred values: "12 values were inferred — check the highlighted fields before
  calculating."
- Low traffic: "A 5-minute TTL rewrites the prefix at most 12×/hour, which is why
  low-traffic lines gain less."
- No cache rate: "$MODEL has no published cache-read rate, so we claim no caching
  savings."
- Budget hit: "The shared AI budget for today is spent. This is deliberate — it
  caps what an abusive visitor can cost us. Everything below still works."
- Footer: "Prices checked 12 Dec 2026 · list prices only."

## Email

Subject lines, in order of test priority:

1. `Your LLM bill: $2,304/month of savings`
2. `Your report is saved (and it keeps working)`
3. `We found $2,304/month — here is the working`

The number in the subject is the whole open-rate strategy; the body repeats the
receipt and links to the report. No images, no tracking pixel, one button.

## OG / Twitter card

- `$2,304/month` in 160px lime, `/month` beside it.
- Caption: `99% less LLM spend, found in one pass`
- Footer: `Free LLM cost audit · 7 providers · no login`, rendered from
  `PROVIDERS` so it cannot drift when the catalog changes

The card is the ad. It has to be legible at 400px wide in a Slack preview, which
is why there is exactly one number and no chart.

## Voice rules

- **Numbers before adjectives.** "$2,304/month" beats "massive savings".
- **Name the assumption.** Every claim that depends on a tier, a split or a
  discount says so in the same sentence.
- **No urgency theatre.** No countdowns, no "3 spots left", no fake scarcity.
- **Say the boring thing.** "Not worth a call" is a feature.
- **Second person, present tense.** "Your workload", "you keep", not "users can
  realise savings".
