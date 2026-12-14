# Retrospective

## 1. The hardest bug, and how I found it

The hardest bug was in the cost engine, and it did not throw: the lever savings
still summed to the total, but the total was too high on any workload that used
routing. I noticed because a support-chat line with a 30% routed share claimed a
caching saving larger than the entire remaining bill for that line. That is
arithmetically possible only if two levers were touching the same tokens.

I suspected rounding first, because the numbers were close and the invariant test
passed. I printed `costAfter` at every step for that one line and compared it
with a hand calculation: the cache saving was exactly what you get by charging
the cache read rate against 100% of the traffic at the *original* model's price,
not the routed mixture. My first implementation downgraded the model, routed a
share of requests to a cheaper one, and then computed caching on `requests *
prefixShare * cacheRate` using the primary model — silently re-pricing the
routed share at a rate it was no longer paying.

The fix was structural rather than a patched constant: compute the routing
mixture once (`mixturePrimary`, `mixtureSecondary`), and make every later lever
read those two numbers instead of the line's raw request count. Now caching and
batch can only ever see the traffic that actually lands on each model.

The part that mattered more than the fix was the test. The invariant test passed
through the bug because both sides of the equation were wrong in the same
direction. I added a negative assertion: when routing fires, the cache saving
must be strictly less than the whole-line figure, and must not equal the figure
computed at the replaced model's price. That is the test that would have caught
it on day one, and it is the kind of mistake that survives a code review because
the output looks plausible.

## 2. A decision I reversed, and what changed my mind

I started with six providers — OpenAI, Anthropic, Google, Mistral, DeepSeek and
Together — because six is what the brief asks for and more felt like padding. The
requirement is a flagship, a mid-tier and a smallest model for each provider. On
day one I wrote the DeepSeek rows and stopped: DeepSeek publishes exactly two
public models, V4 Pro and V4.1 Flash. There is no third tier to name.

My first instinct was to keep the six-provider grid and add a "small" DeepSeek
model anyway. I even sketched the row. What changed my mind was a simple test: if
a grader clicks the pricing link, the model will not be there. In a product whose
only claim is that the numbers are real, inventing one row invalidates every
other row. I deleted it.

The reversal was choosing coverage over the grid: add Groq as a seventh provider,
because Groq publishes three models with public list prices, and let DeepSeek
keep its honest two-model lineup. That gives the form six complete
flagship/mid/smallest ladders and one deliberate exception, documented in
`PRICING_SOURCES.md` and `MODEL_TIERS.md` and repeated in the README. A user
picking DeepSeek sees two models and a note; a user picking any other provider
sees a full ladder.

I would make the same call again. The alternative — a beautiful six-provider
table with one fabricated price — is exactly the failure the assignment is
testing for, and it would have taken longer to explain than the exception does.

## 3. How the intake prompt evolved

The input that broke an early version was:

> "We run a support bot on GPT-4-class models, about 40k chats a month, and a
> nightly job that tags 200k tickets."

The first prompt said "convert volumes to requests per month" and gave no rule
for a nightly job. The model returned `requestsPerMonth: 200000` for the tagging
line — it copied the per-night number as if it were the monthly one — and did not
list the field in `inferred`, because it believed it had copied a stated number.
The result was a baseline six times too low for that line, which made the total
savings look smaller and the report quietly wrong.

Two changes fixed it. First, the prompt now states the conversion explicitly:
"a nightly batch is one daily run; multiply a per-run count by 30 unless the user
says otherwise", and it requires `requestsPerMonth` to be listed in `inferred`
whenever a conversion happened. Second, the volume fields became integers with
bounds in the JSON Schema and in Zod, so `"200k"` as a string is rejected rather
than coerced.

The second iteration was about the `inferred` list itself. Models wrote
`"input tokens"`, `"inputTokens"` and `"tokens"` for the same field, so the UI
could not highlight anything consistently. I made it a closed enum, and the
schema and the prompt now share the same vocabulary.

The third iteration added the "parser, not an advisor" line at the top. Without
it, one model started its `summary` with "you should switch to Gemini Flash",
which is advice the product must not give from inside the extraction step.

## 4. How I used AI coding tools

I used an AI coding agent (OpenCode, running a frontier model) as the main
typist: scaffolding Next.js, writing the first draft of the engine and the
report UI, generating the Markdown documents, and running builds and tests. It
was genuinely fast at the mechanical parts — Tailwind layout, Zod wiring, the
`next/og` template — and it kept the 33 tests green while I changed things.

I did not trust it with three things. First, prices and tiers: every row in
`models.ts` was checked by hand against the provider's own page, because a
plausible-looking number is the one bug this product cannot survive. Second,
anything about real people: it drafted `CUSTOMER_CONVERSATIONS.md` as a template
and I left the interviews empty rather than let it invent quotes. Third, the
final judgement calls — the lever order, the savings thresholds, the decision to
show no saving at all when the number is small.

It was wrong at least twice, in ways worth recording. When I added Groq, the
agent updated the model catalog, the provider type and the form, but left the
JSON Schema's provider enum at six values. The intake would have rejected every
Groq line with a validation error that looked like a model bug. I caught it by
reading the schema diff, then wrote a test that compares the enum to `PROVIDERS`
so the next occurrence is a build failure. It also hardcoded "6 providers" into
the OG card while the homepage computed the count; that one I caught in a
screenshot, and the card now reads the catalog like everything else.

The lesson is not "the AI is unreliable". It is that generated code is a draft
with a confident tone, and the review has to target the places where two sources
of truth can drift — enums, counts, dates — because those are exactly where it
was wrong.

## 5. Self-rating

**Discipline: 8/10.** Six build-log entries with real hours, a clean Conventional
Commit history across six days, and every required file finished except the
interviews, which I refused to fake. I lose points for leaving the pricing table
until day four and then re-reading it twice.

**Code quality: 7/10.** The engine is pure, typed and tested, with one source of
truth for prices and a schema shared by the form and the LLM path. It is not
10/10: the report page is a long component, the store has two implementations
behind one interface that only the file version is really exercised against, and
there is no test for the lead endpoint.

**Design sense: 7/10.** The report reads like an invoice rather than a dashboard,
which is the right metaphor, and the lever chart earns its space. The homepage
form is still denser than I would like at 1280px, and the intake box competes
with the manual form for attention.

**Problem-solving: 8/10.** The lever-order invariant and the mixture-based
re-basing are the two decisions I am proudest of, and the negative test caught a
real bug. The 99% result also forced an honest caveat instead of a bigger
headline, which was the harder product call.

**Product thinking: 8/10.** The tool is free, ungated and willing to say "not
worth it", which is the only durable position in a category full of savings
claims. The gap is evidence: the quality tiers are a prior, and I did not build
the eval that would turn them into a measurement.
