# Tests

```bash
npm test            # vitest run — 40 tests, 4 files
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
```

CI runs all three (`.github/workflows/ci.yml`) on every push and pull request.

The suite is deliberately split by *kind* of risk: the engine (money), the
schemas (untrusted input), the intake wiring (drift between prompt, JSON
Schema and Zod), and the rule-based intake fallback (parsing without a model).
There are no snapshot tests and no tests of React internals —
they would not catch a wrong number, which is the only failure that matters here.

## Engine — 17 tests (`tests/engine.test.ts`)

| # | Test | What it proves | How it fails if the engine regresses |
| --- | --- | --- | --- |
| 1 | Charges list price on input and output independently | Baseline is 100k × (1,000 × $8/1M + 500 × $40/1M) = $2,800 | Any swapped or missing per-M divisor |
| 2 | Keeps the current model when it is already the cheapest that clears the bar | No fake downgrade when nothing is cheaper | Picking "a cheaper model" instead of the cheapest that clears the bar |
| 3 | Does downgrade when a cheaper model clears the same bar | The lever actually fires | A block that always keeps the current model |
| 4 | Never recommends a sub-frontier model when the bar is frontier | Floor is a floor | `>=` becoming `>` or the floor being ignored |
| 5 | Picks the cheapest model that meets the bar, not merely a cheaper one | Compares against named models at the same tier | Sorting by tier, or returning the first match |
| **6** | **Sums lever savings to exactly the total saving** (6 scenarios) | **No double counting** | Any lever measured on the wrong base |
| 7 | Computes caching on the recommended model, never the replaced one | The classic double-count, inverted | Charging cache at the old model's price |
| 8 | Counts nothing for caching when there is no repeated prefix | Zero is a real answer | `prefixShare` ignored |
| 9 | Counts nothing for caching when the model publishes no cache rate | No invented cache rate | Assuming a 90% discount for every model |
| 10 | Counts nothing for batch when no traffic can wait | Batch only applies to the marked share | Discounting everything |
| 11 | Gives low-traffic workloads far less caching benefit | The 5-minute TTL / 12-writes-per-hour model | Ignoring write frequency, which overstates savings on small workloads |
| 12 | Takes the Meterline discount off what is left, not the original bill | 20% is applied last and compounds with nothing | Applying 20% to the baseline |
| 13 | Only routes when the target is genuinely cheaper | Routing cannot manufacture savings | Routing to an equal or more expensive model |
| 14 | Uses the documented split for each task type | Splits are ordered and in (0,1) | A typo that routes 100% of agentic traffic |
| 15 | Adds the lines up and annualises correctly | Report totals are the sum of lines | Rounding or double-summing |
| 16 | Reports lever totals that sum to the saving | Aggregate-level no-double-count | A lever counted twice across lines |
| 17 | Classifies the verdict honestly at the boundaries | `big` / `moderate` / `small` / `none` | Thresholds drifting so everything is a "big win" |

Test 6 is the requirement's "no double-counting" test. It runs six workloads
that exercise the awkward combinations — cached *and* batchable, frontier bar
with a mid-tier current model, a model with no cache rate, 100% batchable — and
asserts both:

```
sum(steps.saving) === savingMonthly
sum(steps.saving) === baselineMonthly − optimisedMonthly
```

If someone reorders the levers and forgets to re-base one of them, the sums
diverge and this fails. That is the failure mode that makes most cost
calculators dishonest, so it gets a dedicated test rather than a comment.

Test 7 deserves a note. It is easy to pass test 6 while still being wrong: claim
caching at the *replaced* model's $0.40/1M after the line has moved to a
$0.015/1M model. The test asserts that when routing happens, the cache saving is
strictly *less* than the whole-line cache saving, and that the saving does not
equal the wrong-model figure. It is a negative assertion on the specific mistake.

## Schema / validation — 9 tests (`tests/validation.test.ts`)

| # | Test | What it proves |
| --- | --- | --- |
| 18 | Accepts well-formed structured output and keeps the inferred flags | The happy path, including `inferred` round-tripping |
| 19 | Rejects a field of the wrong type (`"about forty thousand"`) | No coercion of prose into numbers |
| 20 | Rejects out-of-range numbers (`cacheablePrefixPct = 140`) | A percentage above 100 cannot reach the maths |
| 21 | Rejects an empty line list | "no workload" is a failure, not a $0 report |
| 22 | Maps an unknown model to the provider's mid-tier and flags it | Graceful fallback, visible to the user (`resolvedNote`) |
| 23 | Rejects an unknown provider | Closed provider set |
| 24 | Accepts a valid manual workload | Manual path and intake path use the same shape |
| 25 | Catches a model that does not belong to the selected provider | Cross-field validation (`anthropic` + `gpt-6.3-astra` fails on `lines.0.provider`) |
| 26 | Requires at least one line | The form cannot submit an empty report |

Tests 18–23 are the "≥2 LLM validation" requirement; 19, 20 and 22 are the ones
that would catch a model slowly drifting into plausible-but-wrong output.

## Intake wiring — 7 tests (`tests/intake.test.ts`)

| # | Test | What it proves |
| --- | --- | --- |
| 27 | Names every model id the prompt advertises | `catalogForPrompt()` cannot omit a model |
| 28 | Gives the model every provider the app can bill | JSON Schema enum === `PROVIDERS` keys |
| 29 | Requires the same fields Zod validates | The provider schema and our schema cannot drift |
| 30 | Caps line count where the prompt says eight | `maxItems: 8` === `INTAKE_MAX_LINES` |
| 31 | Reports `not_configured` without a network call | Missing key is a clean 503 path, not a crash |
| 32 | Prices a call from token counts at the configured rate | Self-metering maths |
| 33 | Keeps a typical intake call far below the $5 daily cap | 10,000 calls < $5 at the default rates |

Test 28 exists because of a real bug: Groq was added as a seventh provider and
the JSON Schema enum still had six values. Validation would have rejected every
Groq line with no obvious symptom. The test now makes that a build failure.

## Rule-based intake fallback — 7 tests (`tests/heuristic.test.ts`)

| # | Test | What it proves |
| --- | --- | --- |
| 34 | Concrete sentence → valid line with the stated volume | "40k chats", "2k token prompt", "400 output tokens", model and cache hint all honoured |
| 35 | Two kinds of work → two lines | Sentence splitting does not collapse a mixed workload |
| 36 | Explicit quality language maps to the bar | "must stay frontier" → `frontier`, "whatever is cheapest" → `cheapest` |
| 37 | Picks a real catalog model on its own provider | "Gemini 3.8 Flash" resolves to a `google` model, never another provider's |
| 38 | Every line passes `intakeLineSchema` | The fallback cannot emit a shape the model path would be rejected for |
| 39 | Refuses text with no workload | "hello there" is an error, not a fabricated line |
| 40 | Defaulted fields are all marked `inferred` | The user can see exactly what the parser guessed |

Tests 34 and 37 caught real bugs during development: splitting on every full stop
broke "GPT-6.2" and "Gemini 3.8" into two sentences, and a loose "output"
context window mislabelled a prompt-token figure as output tokens.

## What is *not* tested, and why

- **The LLM itself.** There is no eval suite against a live model. A unit test
  cannot assert the quality of a generation; the schema tests assert that bad
  output cannot reach the engine. A proper eval (200 samples, graded) is the top
  item in `RETRO.md`.
- **The email send.** It is a single `fetch` with a timeout, and asserting on a
  third-party API would make the suite flaky. The failure path (`failed` /
  `skipped`) is exercised by the type system and the UI copy.
- **Rate limiting end to end.** The counters are upserts against a primary key;
  the route wiring is three lines. It was verified manually against a running
  build (6 calls, then 429 with the documented message) rather than mocked.
- **Visual regression.** Lighthouse covers the things that matter here
  (contrast, labels, performance); pixel diffs would add maintenance without
  catching a pricing bug.

## Manual checks I ran before shipping

1. Production build, `npm start`, `/api/health` reports the expected storage and
   feature flags.
2. POST a two-line workload → 200 with an id → `/r/<id>` renders the report,
   the OG image and the Twitter card return `image/png`.
3. Intake against a mock OpenAI-compatible server → 200, two validated lines,
   inferred fields preserved, cost metered.
4. Daily cap: six calls with distinct `x-forwarded-for` values, seventh returns
   429 `{"reason":"budget"}` with the documented message.
5. Lighthouse mobile on `/`, `/r/<id>` and `/methodology`.
6. A 99%-savings report to confirm the high-savings caveat and the "no quality
   risk" copy render correctly at the extreme.
7. A $3/month workload to confirm the low-savings path offers price alerts, not
   a sales call.
8. The deployed URL (Vercel + Neon): `/api/health` reports `storage: "postgres"`,
   a two-line POST to `/api/reports` returns an id that renders at `/r/<id>`,
   both OG/Twitter images return `image/png`, and `/api/intake` with no model key
   returns `200` with `source: "rules"` and two schema-valid lines.
