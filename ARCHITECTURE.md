# Architecture

Downshift is a Next.js 15 App Router application deployed as a single Node
service with a Postgres database. This document explains the layer choice, the
data model, the engine, and the places where the design is deliberately
conservative.

## The shape

```
Browser
  │  HTML (server-rendered) + one client island (the form)
  ▼
Next.js (Node runtime)
  ├── app/page.tsx ─────────── hero, levers, FAQ (server components)
  ├── components/intake-form ─ client island, localStorage persistence
  ├── app/r/[id]/page.tsx ──── server-rendered report, dynamic metadata
  ├── app/r/[id]/opengraph-image.tsx ─ PNG via next/og (Satori)
  ├── api/reports  ─────────── validate → compute → persist → id
  ├── api/intake   ─────────── rate limit → budget → LLM → validate
  ├── api/leads    ─────────── rate limit → validate → email → persist
  └── api/health   ─────────── storage mode, intake/email configuration
        │
        ├── lib/engine/*  ──── pure, deterministic, tested
        ├── lib/intake/*  ──── prompt, JSON Schema, HTTP client, metering
        └── lib/server/*  ──── store, Postgres pool, limits, email, ids
        ▼
   Postgres (reports, leads, rate_limits, llm_usage)
```

## Data flow, from a sentence to a report

1. **Input.** The user types a paragraph in the intake box, or builds rows by
   hand. Both paths produce the same `Workload` shape; the form keeps it in
   `localStorage` so a reload does not lose work.
2. **Extraction (optional).** `POST /api/intake` checks configuration, the
   per-IP limits and the daily budget, then calls the LLM once with the paragraph
   and a strict JSON Schema. The response is parsed, validated with Zod, and
   unknown model ids are mapped to the provider's mid-tier with a visible note.
   Nothing is computed here.
3. **Calculation.** The form posts the workload to `POST /api/reports`. The route
   re-validates it (never trusting the client), runs `computeReport`, and gets
   pure numbers: baseline, five lever steps per line, a recommended model, three
   comparison options and totals.
4. **Persistence.** The report JSON and the workload are written to Postgres
   under a short id. The write happens *before* any email is requested, so every
   report has a URL immediately.
5. **Report.** `/r/[id]` reads the stored artifact and server-renders it. The
   page contains no email or company. Metadata, the OG image and the Twitter card
   are all derived from the same stored JSON, so they cannot disagree.
6. **Lead (optional).** `POST /api/leads` rate-limits, validates and stores the
   email and company in a separate table, then sends one transactional email. If
   email fails, the lead is still stored and the UI says so instead of claiming a
   send.

## Why this layer

The brief asks for a deployable TypeScript web app with an AI intake, a
deterministic engine, a database-backed lead flow and dynamic social images. The
candidates were:

**A static site plus client-side calculation.** Fastest to ship and trivially
cheap to host, but it cannot store leads, cannot rate-limit, cannot keep the LLM
key off the client, and cannot generate an OG image per report. Three of the six
requirements are impossible in this shape. Rejected.

**A separate SPA and API service.** Correct boundaries, but it doubles the
deployment surface for no benefit at this size. The report page needs
server-rendered metadata and an OG image anyway, so a Node server is required
regardless. Two deploys, two cold starts, two sets of secrets.

**Next.js with the App Router.** One deployable, server-rendered report pages
(good for sharing and for Lighthouse), route handlers on the same origin as the
UI, `next/og` for the social card, and server components that keep the client
bundle at ~113 kB first load. The trade-off is coupling to a framework that
changes quickly; the app is deliberately thin enough that the engine, schema and
store could be lifted into anything else in a day.

**Rails / Django / Go.** Fine choices, but the deliverable is TypeScript. Sharing
the model catalog, the Zod schema and the types between the engine, the API and
the UI is the main source of correctness in this app, and that only happens in
one language.

Deployment target: Vercel (Node runtime) or any container. Postgres: Neon or any
managed instance. No Redis, no queue, no cron.

## Data model

Four tables, created idempotently on first use (and in `data/schema.sql`):

```sql
reports(id, created_at, workload jsonb, report jsonb,
        baseline_monthly, savings_monthly, ip_hash)

leads(id, report_id fk, email, company, role, spend_band,
      intent, email_status, ip_hash, created_at)

rate_limits(bucket, window_start, hits, primary key (bucket, window_start))

llm_usage(day primary key, requests, input_tokens, output_tokens, cost_usd)
```

Decisions worth naming:

- **The report is stored at creation, before any email is asked for.** Every
  report has a public URL immediately. The email flow is a convenience, not a
  gate, so a user who never gives an email still gets a shareable link.
- **Leads and reports are separate tables with no join in any public code
  path.** The public page reads `reports` only. There is no query that returns
  `email` alongside a report. Deleting a report cascades its leads, which is the
  GDPR-shaped delete.
- **`workload` and `report` are JSONB.** The engine evolves faster than a
  relational schema should; the report is a rendered artifact, not a normalized
  domain model. The two numeric columns exist so you can answer "how much
  savings did we find this week?" without parsing JSON.
- **IPs are hashed with a salt** (`IP_HASH_SALT`), truncated to 32 hex chars.
  They are used for rate limiting and never displayed.
- **`llm_usage` is one row per day**, upserted with `on conflict`. It is the
  ledger behind the spend cap.

Without `DATABASE_URL`, the store falls back to a JSON file in `.data/`
(`.data` is git-ignored). This exists so `npm run dev` works with zero setup. It
is explicitly **not** production-safe on serverless hosts: `/tmp` is ephemeral,
so share links would 404 after a cold start. The health endpoint reports which
mode is active, and the README says the same thing.

## The engine

`lib/engine/` is pure TypeScript with no I/O and no clock except an injected
`Date`. Three files:

- `models.ts` — the 24-model catalog, one source of truth for prices, cache
  rates, batch discounts, context and quality tiers.
- `compute.ts` — the levers.
- `schema.ts` — Zod for the manual form and the intake output.

The lever order is fixed and additive:

1. **Downgrade** — replace the model with the cheapest one that clears the
   quality floor for that task. This goes first because it changes the unit
   prices every later lever multiplies.
2. **Routing** — send the documented "easy share" one tier below the floor,
   measured on the downgraded model, and only if the target is strictly cheaper.
3. **Caching** — split each request into repeated prefix and fresh input; charge
   the cache-read rate on the prefix and the write premium where the provider
   has one. The 5-minute TTL implies at most 12 writes/hour, so low-traffic
   lines get almost no benefit and the report says so.
4. **Batch / off-peak** — discount only the share of requests the user marked as
   able to wait, using each model's published discount.
5. **Committed capacity** — a flat 20% off whatever remains. Last, so it cannot
   inflate an earlier lever.

Every step records `costAfter`, and `saving` is the difference from the previous
step. The invariant `sum(steps.saving) === baseline − optimised` is asserted in
tests across six scenarios. This is the "no double counting" requirement, and it
is a test rather than a promise.

The engine also computes three comparison rows per line (the recommended model
plus the next-cheapest models that clear the bar), an `effectiveInputPerM` /
`effectiveOutputPerM` after caching and batch, and a verdict:
`big ≥ $1,000`, `moderate ≥ $50`, `small > $0.50`, otherwise `none`. The UI uses
those boundaries to say "not worth a sales call" instead of inventing urgency.

## The intake

One endpoint, one job: paragraph → validated rows. The client sends
`{ description }`; the route enforces, in order:

1. **Length** — 15–1,200 characters (400 with a specific message).
2. **Rate limit** — 6/hour and 20/day per hashed IP (fixed windows).
3. **No key configured?** A labelled rule-based parser (`lib/intake/heuristic.ts`)
   fills the same schema-validated rows and returns `source: "rules"`. No
   network call, no spend, and the UI shows "Rule-based fallback · no model used".
4. **Daily budget** — `llm_usage` for today `< DAILY_LLM_CAP_USD` (default $5).
5. **Call** — OpenAI-compatible `chat/completions`, `json_schema` first, then
   `json_object`, 12s timeout, at most four attempts total.
6. **Validate** — parse JSON, strip fences, Zod. Unknown model → provider
   mid-tier + `resolvedNote`.
7. **Meter** — write token counts and cost to `llm_usage` even when validation
   failed, because the tokens were still spent.
8. **Fallback** — if the model failed at any step, the rule-based parser gets
   one shot, labelled `source: "rules"` with the failure reason; if it cannot
   find a workload either, the specific error is returned and the manual form
   is untouched.

The rule-based parser splits sentences into clauses, looks for task keywords,
counts, token sizes, quality language and model/provider names, validates
against the same Zod schema, and marks every defaulted field in `inferred`.
It never sees or produces prices.

The model never sees prices. The prompt is in `PROMPTS.md` and generated in
`lib/intake/prompt.ts`.

## Abuse protection

| Vector | Control |
| --- | --- |
| LLM cost farming | 6/hour + 20/day per IP, 1,200-char input, `max_tokens: 1400`, $5/day ledger enforced in code |
| Report spam | 15/hour, 60/day per IP, 96 kB body cap, max 12 lines, Zod bounds |
| Lead spam | 5/hour, 15/day per IP, honeypot field, JSON-only, max lengths |
| Email harvesting | report pages never contain emails; no endpoint lists reports |
| Scraping the catalog | it is public by design (it is the product) |

Fixed windows in Postgres rather than Redis: the write volume is trivial, the
database is already a dependency, and a `primary key (bucket, window_start)`
upsert is atomic. A sliding window would be more accurate at the boundary, which
does not matter for a $0.0004 call.

**Why $5/day is enforceable.** The cap is checked *before* the call against a
ledger written *after* it, so the worst case is one call over the cap (~$0.0004
at the default model). There is no path that spends without writing a row. If
the ledger write fails, the next request does not see the spend — a real risk,
and the reason the cap is 1,000× a single call rather than 2×.

## Rendering and performance

- The homepage is a server component except for the form island. The levers,
  FAQ and footer ship zero JavaScript.
- No chart library. The lever chart is five divs with widths; a 40 kB chart
  bundle would cost more Lighthouse points than it buys.
- No web fonts. System UI fonts avoid a render-blocking request and a layout
  shift.
- `next/og` renders the social card from the stored report, so the image always
  matches the numbers. Satori only supports a CSS subset, so the glow is two
  absolutely-positioned circles rather than a gradient.
- Report pages are `force-dynamic`: a report must reflect what was stored, and
  caching a page that includes a lead form invites stale CSRF-ish mistakes.

Measured on a production build, mobile Lighthouse, 14 Dec 2026: **Performance
89–94, Accessibility 100, Best Practices 100, SEO 100** across repeated runs.
Details and the exact command are in `README.md`.

## Failure modes and what happens

| Failure | Behaviour |
| --- | --- |
| Postgres down | API returns 500; UI shows "we could not calculate". No partial writes. |
| Email provider down | Lead is stored with `email_status = failed`; the UI shows the share link instead of claiming an email was sent. |
| LLM down / slow / no key | Labelled rule-based fallback (or an error with the reason); manual form unaffected. |
| LLM returns garbage | Rejected by schema; fallback tried, then a specific error — nothing unvalidated enters the engine. |
| Budget exhausted | 429 with an explanation; manual form unaffected. |
| Unknown model in a stored report | `requireModel` throws at read time, which would 500 a report. Accepted: reports are written by the same catalog version. A migration would re-price old reports. |

## What I would change at 10,000 reports a day

That is roughly 250× the current target (1,200 reports a month), so the write
path, not the engine, becomes the design problem:

- Partition `reports` by month, keep the id index thin, and move reads to a
  replica.
- Move rate limits to Redis with a sliding window, and add a global token bucket
  in front of the LLM.
- Make report reads cacheable at the edge with an `updated_at`-based tag.
- Add a queue for email so a slow Resend call does not sit in the request path.
- Store an engine version with each report and re-price in the background when
  prices change, instead of freezing the artifact.
- Add an eval harness that grades 200 real requests before the engine is allowed
  to recommend a 50× downgrade. The current tier system is a prior; at scale it
  must become a measurement.

## Deliberate omissions

- **No accounts.** Nothing in the brief needs one, and auth would add a session
  store, a password reset flow and a much larger attack surface.
- **No client-side analytics.** The product's claim is "no tracking"; a
  third-party script would break Best Practices and the promise.
- **No AI-generated prose in the report.** The recommendation text is templated
  from the computed numbers. If the model wrote it, the numbers and the story
  could disagree.
