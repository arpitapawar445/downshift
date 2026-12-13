-- Downshift schema. The app creates this automatically on first use
-- (lib/server/store.ts), but running it by hand is fine and idempotent.
--
--   psql "$DATABASE_URL" -f data/schema.sql

create table if not exists reports (
  id text primary key,
  created_at timestamptz not null default now(),
  workload jsonb not null,
  report jsonb not null,
  baseline_monthly numeric(14,4) not null,
  savings_monthly numeric(14,4) not null,
  ip_hash text
);

create table if not exists leads (
  id text primary key,
  report_id text not null references reports(id) on delete cascade,
  email text not null,
  company text,
  role text,
  spend_band text,
  intent text not null,
  email_status text not null,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists leads_report_idx on leads (report_id);
create index if not exists leads_created_idx on leads (created_at desc);

create table if not exists rate_limits (
  bucket text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (bucket, window_start)
);
create index if not exists rate_limits_window_idx on rate_limits (window_start);

create table if not exists llm_usage (
  day date primary key,
  requests integer not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  cost_usd numeric(12,6) not null default 0
);
