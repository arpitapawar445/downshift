# Downshift

**Downshift** is a free, no-login cost audit for engineering leads at 20–150
person SaaS companies who pay $5k–$50k a month for LLM APIs. Paste your workload
— or describe it in one sentence — and get a shareable report with today's bill,
the cheapest model that still clears your quality bar for each task, and the
caching, batch and routing savings you are leaving on the table. Every lever is
measured on the bill the previous lever left behind, so the numbers add up and
nothing is counted twice.

| Submission link | |
| --- | --- |
| Live deploy | **https://downshift-gray.vercel.app** |
| Example report | https://downshift-gray.vercel.app/r/k7w07b6m8q |
| Repository | https://github.com/arpitapawar445/downshift |
| Demo video | _pending — 2-minute walkthrough: intake → report → share → lead_ |

![The intake page, with the plain-English box above the manual form](docs/home.png)

![A report: headline savings, the receipt, the lever chart and per-line options](docs/report.png)

![The methodology page explaining why the lever order matters](docs/methodology.png)

---

## What is in the box

| Requirement | Where it lives | Notes |
| --- | --- | --- |
| Multi-line workload, 7 providers, flagship/mid/smallest | `components/intake-form.tsx`, `lib/engine/models.ts` | 24 models, 7 providers. Form state (and the AI-visibility toggle) persists in `localStorage`. |
| Plain-English AI intake, structured output, schema validation, inferred fields, fallback | `app/api/intake/route.ts`, `lib/intake/*`, `lib/engine/schema.ts` | The only LLM call in the product. Strict JSON Schema + Zod. Every guessed value is flagged and highlighted. |
| Deterministic engine, no double counting | `lib/engine/compute.ts` | Fixed order: downgrade → routing → caching → batch → committed. `sum(lever savings) === baseline − optimised` is a test. |
| Results: headline, per-line breakdown, top-3 models, lever chart, honest low-savings path | `app/r/[id]/page.tsx`, `components/results/*` | Under $50/month the report says so and offers price alerts instead of a call. |
| Lead capture in a real backend + email + abuse protection | `app/api/leads/route.ts`, `lib/server/store.ts`, `lib/server/email.ts` | Postgres, per-IP fixed windows, honeypot, hard $5/day LLM cap, documented cap behaviour. |
| Public share URL with no email/company, dynamic OG + Twitter card | `app/r/[id]/page.tsx`, `app/r/[id]/opengraph-image.tsx` | The card is rendered from the stored report, so it cannot disagree with the page. |

Supporting documents: [ARCHITECTURE.md](ARCHITECTURE.md) ·
[PRICING_SOURCES.md](PRICING_SOURCES.md) · [MODEL_TIERS.md](MODEL_TIERS.md) ·
[PROMPTS.md](PROMPTS.md) · [TESTS.md](TESTS.md) · [BUILD_LOG.md](BUILD_LOG.md) ·
[RETRO.md](RETRO.md) · [GTM.md](GTM.md) · [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) ·
[METRICS.md](METRICS.md) · [LANDING_COPY.md](LANDING_COPY.md) ·
[CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md).

## Run it locally

```bash
# Node 20+
npm install
cp .env.example .env.local     # then fill in what you have
npm run dev                    # http://localhost:3000
```

Nothing is required to try it. With no env vars at all:

- reports are stored in `.data/store.json` (git-ignored, **local dev only**),
- the plain-English box is disabled with an honest message,
- the manual form, engine, report page, share link and OG image all work,
- leads are stored but no email is sent.

That is deliberate: the AI is a convenience, not the product.

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | production | Postgres. Enables `reports`, `leads`, `rate_limits`, `llm_usage`. Without it the JSON file store is used. |
| `LLM_BASE_URL` | no | Any OpenAI-compatible endpoint. Default `https://api.openai.com/v1`. |
| `LLM_API_KEY` | for intake | Unset ⇒ the plain-English box is disabled, everything else works. |
| `LLM_MODEL` | no | Default `gpt-6-luna`. Any model that supports JSON output. |
| `DAILY_LLM_CAP_USD` | no | Default `5`. Checked before each call, metered after. |
| `LLM_INPUT_PRICE_PER_M`, `LLM_OUTPUT_PRICE_PER_M` | no | Used only to meter our own spend. Defaults $0.10 / $0.50. |
| `RESEND_API_KEY` | no | Transactional email. Unset ⇒ lead saved, UI says email is not configured. |
| `EMAIL_FROM` | no | Default `Downshift <reports@downshift.app>`. |
| `NEXT_PUBLIC_SITE_URL` | production | Used in emails, canonical URLs and OG metadata. |
| `NEXT_PUBLIC_REPO_URL` | no | Repository used by the "view the source" links. Defaults to the submission repo. |
| `IP_HASH_SALT` | recommended | Salt for IP hashing. A dev default exists; set a real one in production. |

No secret is ever imported into a client component. The only `NEXT_PUBLIC_`
value is the site URL.

### Scripts

```bash
npm run dev        # dev server
npm run build      # production build
npm run start      # serve the build
npm run lint       # eslint (Next core-web-vitals + typescript)
npm run typecheck  # tsc --noEmit
npm test           # vitest, 40 tests
npm run db:init    # apply data/schema.sql to DATABASE_URL
```

### Deploy

1. Create a Postgres database (Neon free tier is enough) and run `npm run db:init`
   with `DATABASE_URL` set. The app also creates the schema on first write, so
   this step is belt-and-braces.
2. Deploy the repo to Vercel (or any Node host) with the env vars above.
3. Set `NEXT_PUBLIC_SITE_URL` to the real origin and redeploy — canonical URLs
   and OG images are built from it.
4. Hit `/api/health` to confirm storage mode, intake and email configuration.

## How the maths works

Five levers, one fixed order, each measured on the previous step's bill:

1. **Downgrade** — the cheapest model that clears the quality floor for that
   task. Changes the unit prices every later lever multiplies.
2. **Routing** — the documented "easy share" of traffic (70% classification,
   45% summarisation, 35% RAG, 30% chat, 20% code, 10% agentic) goes one tier
   lower, and only if the target is strictly cheaper.
3. **Caching** — repeated prefix billed at the cache-read rate, with a 5-minute
   TTL that implies at most 12 writes/hour. Low-traffic lines gain almost
   nothing, and the report says so.
4. **Batch / off-peak** — only the share of requests marked as able to wait.
5. **Committed capacity** — a flat 20% off what remains. Last, so it compounds
   with nothing.

The invariant is tested six ways, including the classic double-count: claiming
cache savings at the old model's price after the line has already been
downgraded. See `TESTS.md`.

Prices are official list prices, read on **2026-12-12**, with each source linked
in [PRICING_SOURCES.md](PRICING_SOURCES.md). Quality tiers are per task type and
argued in [MODEL_TIERS.md](MODEL_TIERS.md).

## The AI, precisely

- One endpoint (`/api/intake`), one call, one job: paragraph → rows.
- The model never sees prices and never writes the report.
- Output is constrained by a strict JSON Schema and re-validated with Zod. A
  failure is shown to the user and the manual form is untouched.
- With no model key configured (as on the live demo) or when the model fails,
  a labelled rule-based parser fills the same `Workload` shape, returns
  `source: "rules"` and the form shows "Rule-based fallback · no model used".
  It passes the same Zod validation and never touches prices.
- Every guessed field is listed in `inferred` and highlighted in the form; a
  field the user stated is not flagged.
- Input is capped at 1,200 characters, output at 1,400 tokens, calls at
  6/hour and 20/day per IP, and spend at $5/day in total.
- Hide the intake box and the product is identical. The preference is
  remembered.

The prompt, the JSON Schema and the four iterations it took are in
[PROMPTS.md](PROMPTS.md).

## Abuse protection

| Control | Limit | Where |
| --- | --- | --- |
| Intake per IP | 6/hour, 20/day | `lib/server/guard.ts`, `rate_limits` |
| Reports per IP | 15/hour, 60/day | same |
| Leads per IP | 5/hour, 15/day + honeypot | same |
| Report body | 96 kB | `app/api/reports/route.ts` |
| Description | 1,200 chars | `app/api/intake/route.ts` |
| LLM spend | $5/day, enforced before the call | `app/api/intake/route.ts`, `llm_usage` |

When the cap is hit, the endpoint returns 429 with a message that explains it is
a shared budget and that the manual form still works. The worst case is one call
over the cap (~$0.0004), because the ledger is written after each call.

IPs are salted-hashed; raw addresses are never stored. Report pages contain no
email or company — leads live in a separate table that no public query joins.

## Performance and accessibility

Production build, Lighthouse **mobile** preset, 14 Dec 2026 (Chrome headless,
simulated slow 4G, 4× CPU):

| Category | Score |
| --- | --- |
| Performance | 89–94 (repeated runs) |
| Accessibility | 100 |
| Best Practices | 100 |
| SEO | 100 |

Reproduce with:

```bash
npm run build && npm run start
npx lighthouse http://localhost:3000 --only-categories=performance,accessibility,best-practices,seo
```

Same audit against the deployed URL (**https://downshift-gray.vercel.app**),
Lighthouse mobile, 15 Dec 2026, six runs: Accessibility 100, Best Practices 100
and SEO 100 on every run; Performance **87–95 across the five warm runs**
(LCP 0.9–1.2 s, TBT 250–650 ms, CLS 0). The first run after a period of
inactivity scored 72 (TBT 1.4 s) — a Vercel serverless cold start, stated here
rather than dropped. Run it a couple of times: free-tier Vercel from India to
`iad1` has real jitter.

How the scores are protected: server components for everything except the form,
no chart library, no web fonts, no third-party scripts, explicit labels on every
control, `aria-live` on async status, visible focus rings, and a contrast floor
of ~5:1 for small text.

## Decisions

Five trade-offs that shaped the build, and what each one costs.

1. **Next.js App Router over a static SPA plus a separate API.** The report needs
   a server-rendered page, per-report metadata, a dynamic OG image, a database
   and an LLM key that must never reach the browser. Rejected: static hosting
   (cannot store leads or hide the key) and two services (two deploys, two cold
   starts, no benefit at this size). Cost: coupling to a fast-moving framework.
   The engine, schema and store are plain TypeScript, so the UI could be replaced
   in a day.

2. **Postgres fixed windows over Redis for rate limits.** The database is already
   a dependency, the write volume is trivial, and a `primary key (bucket,
   window_start)` upsert is atomic. Cost: a fixed window lets a caller do 2× the
   limit across a boundary. At $0.0004 per intake call that is acceptable;
   a global token bucket is the upgrade at 1,000× traffic.

3. **Store the report at creation, before asking for an email.** Gating the
   artifact behind an email would raise the lead rate and kill the sharing loop
   that produces cheap acquisition. Cost: reports are unlisted, not private, and
   the README says so. Leads live in a separate table that no public query joins.

4. **Hand-rolled bars, no chart library and no web fonts.** A 40 kB chart package
   and a font request would cost more Lighthouse points than they buy. Cost: the
   lever chart is less flexible than a real charting library, and the design is
   system-font plain. Benefit: 90 Performance / 100 / 100 on mobile, and the
   homepage ships no JavaScript except the form.

5. **Quality tiers as a documented prior, not an eval.** The engine recommends
   the cheapest model that clears the user's bar, using per-task tiers argued
   from vendor docs and public benchmarks. An eval on the customer's data would
   be better and is the first thing I would build next. Cost: a 99% saving can be
   arithmetically right and practically wrong, so the report prints the
   assumption and tells you to spot-check 100 requests.

## Known limitations

- **Prices are list prices.** Enterprise discounts, long-context surcharges,
  retries and reasoning-token inflation are not modelled, and the report says so.
- **Quality tiers are a prior, not an eval.** A 99% saving can be arithmetically
  correct and practically wrong if your bar is optimistic. The report says that
  out loud when savings exceed 85%.
- **Routing splits are assumptions.** They are printed on every report.
- **The JSON file store is not production-safe.** Set `DATABASE_URL`.
- **No auth.** Reports are unlisted, not private. Anyone with the link can read
  one; that is the point of a share URL, but it means "unlisted" ≠ "secret".
- **Report artifacts are frozen.** If a provider changes a price, old reports
  keep the old numbers. A re-pricing job is the next thing I would build.

## What I would do with another week

1. An eval harness: 200 real requests per user, graded by rubric, so the tier is
   a measurement rather than a prior.
2. A "compare to invoice" import (CSV) that reconciles the model against actual
   spend, which is the fastest way to find where the model is wrong.
3. Re-price stored reports on a price change, with a visible "prices updated"
   note.
4. A team view: several workloads under one account, and a shared settings page
   for quality bars.
