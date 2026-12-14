# Retrospective

## 1. What does this product actually do, and what did you deliberately leave out?

Downshift answers one question in under a minute: what should this LLM workload
cost, and which cheaper model is still good enough? It takes a workload (typed
or described in a sentence), prices it against 24 models at list prices, and
applies five levers in a fixed order. The output is a shareable report with a
headline number, a per-line breakdown, the three cheapest viable models for each
line, and an honest verdict when the saving is too small to matter.

I left out three things on purpose. First, accounts. Nothing in the brief needs
one, and auth would have eaten a day and added a session store to secure. Second,
a chart library. The lever chart is five divs with widths; a 40 kB dependency
would have cost more Lighthouse points than it bought. Third, any AI-written
prose in the report. The recommendation text is templated from computed numbers.
If a model wrote the narrative, the story and the arithmetic could disagree, and
the user would have no way to tell which one was wrong.

The omission I am least comfortable with is a real eval. The quality tiers are a
defensible ordering based on public information, not a measurement on the user's
data. I say that in three places in the product, but "we told you it might be
wrong" is not the same as "we checked". That is the first thing I would build
next, and it is the difference between a calculator and a recommendation engine.

The product is also deliberately narrow. It does not ingest invoices, does not
connect to a provider account, and does not model embeddings, retries or
non-token charges. Each of those is a plausible next feature and each would have
made the first version later and less trustworthy. A cost tool earns trust by
being obviously right about a small surface before it gets ambitious.

## 2. What was the hardest technical decision, and where did you get it wrong?

The hardest decision was the lever order, because it determines whether the
numbers are honest. The naive approach — compute a caching discount, a batch
discount and a downgrade discount independently and add them — is what most
calculators do and it is wrong, because each discount is a percentage of a
different bill. A 50% batch discount applied to the pre-downgrade price is a
larger number than the same discount applied to the post-downgrade price, and
adding both to a headline double-counts the overlap.

I fixed it by making the engine sequential and additive: each lever transforms
the running monthly cost, and the saving is the difference from the previous
step. That gives a testable invariant, `sum(savings) === baseline − optimised`,
which now runs across six scenarios including the awkward combinations (cached
and batchable, no cache rate, 100% batchable).

Where I got it wrong was routing. My first implementation applied the downgrade
and then routed 30% of traffic to a cheaper model, but measured the caching lever
on the full line rather than the routed mixture. Test 6 still passed — the sums
were internally consistent — while the cache saving was overstated, because the
routed share had already moved to a model with a different cache rate. I caught
it by writing test 7 as a negative assertion: the cache saving must be strictly
less than the whole-line figure when routing happens, and must not equal the
figure computed at the replaced model's price. That is the kind of bug that
survives a code review and dies to a test.

The second mistake was retrying a failed LLM call in the same response format
four times. A provider that does not support `json_schema` returns 400 every
time; the retries were guaranteed to fail and added three seconds of latency.

## 3. What would you do differently if you started over?

I would write the pricing table last, not first. I started with 21 models and
spent Day 1 and part of Day 2 on a catalog that I then had to extend twice: once
when I realised DeepSeek could not satisfy the three-tier requirement, and once
when I added Groq to fix it. Every model I add changes the cheapest-model
recommendation, which changes the numbers in the example report, the screenshots
and the documentation. The catalog is the highest-churn part of the product and I
treated it as the most stable.

I would also build the intake *after* the manual form's schema, not alongside it.
I initially had two shapes — one for the LLM output and one for the form — and
they drifted within a day: `summary` was required in one and not the other, and
`inferred` was free text in one and an enum in the other. Now both go through the
same Zod primitives and a test compares the JSON Schema's required fields to the
Zod keys. Starting from the shared shape would have avoided the detour.

On process: I would keep a running list of every assumption as I made it, in the
order I made it. I reconstructed the assumptions list at the end from the code,
and I know at least one (the routing splits) changed twice without a note. That
list is now printed on every report, which is the right place for it, but the
history of *why* it changed is gone.

Finally, I would run Lighthouse on Day 3 rather than Day 6. The contrast failure
was a one-line palette change; finding it on the last day meant re-running the
build and the screenshots instead of fixing it while the styles were fresh.

## 4. Where is this most likely to be wrong, and how would you find out?

The most likely error is not arithmetic. It is the quality tier of a model on a
specific customer's data. A model can be tier 3 overall and tier 1 on legal
clauses, a particular dialect, or a proprietary JSON schema. When that happens,
the report recommends a 50× cheaper model, the saving is real, and the product
gets worse. The second most likely error is the routing split: the claim that 30%
of chat traffic is easy enough for a tier-2 model is a judgement, not a
measurement, and it is the lever with the least evidence behind it.

I would find out with a small, boring experiment. Take 200 real requests from the
customer's logs, run them through the current model and the recommended one,
grade both with a task-specific rubric (exact match for extraction, a pairwise
judge for chat, tests for code), and compare pass rates to the price ratio. If
the cheaper model passes 97% at 5% of the cost, the recommendation is safe. If it
passes 80%, the tier is wrong and the engine should know that before it prints a
number.

The third likely error is the baseline itself: enterprise discounts,
long-context surcharges and reasoning-token inflation all make the real invoice
higher than the model. That one is cheap to check — ask for a redacted invoice or
a CSV export and reconcile — and it is the fastest way to find out whether the
tool is useful or merely plausible.

I would also watch the share-link behaviour. Reports are unlisted, not private.
If people paste them into public channels expecting confidentiality, that is a
product failure even though it is documented.

## 5. What did you learn about the business, and what would you do in week two?

The business is not "save money on tokens". It is "make a decision about model
quality with a number attached". Every team I have watched optimise LLM cost hits
the same wall: the finance number says switch, the engineering instinct says the
cheaper model is worse, and nobody has evidence either way, so nothing happens.
The valuable artifact is not the discount — it is the defensible comparison that
lets an engineer say yes.

That reframes the product. A report with a 99% saving is a lead magnet but a weak
sales tool, because the customer does not believe it. A report with a 22% saving
and a spot-check plan is a conversation. That is why the low-savings path offers
price alerts instead of a call, and why the high-savings path says "validate
this" in the hero rather than "book now". The honest version converts better
because it survives the second meeting.

Week two would be three things. First, the eval harness above, packaged as a
"quality check" step in the report: upload 50 examples, get a pass rate.
Second, invoice reconciliation, because "your bill is $18k and our model says
$17.2k, here is the $800 gap" is the most credible sentence the product can say.
Third, a price-change monitor: the catalog has a date, prices move, and a
customer who gets an email the day a model they use gets cheaper has a reason to
come back that has nothing to do with a sales rep.

The thing I would not add is another provider. Twenty-four models is already more
than a buyer can hold in their head; the constraint is trust, not coverage.
