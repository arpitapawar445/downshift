import { promises as fs } from "node:fs";
import path from "node:path";
import { hasDatabase, query } from "./db";
import { newId } from "./ids";
import type { Report, Workload } from "@/lib/engine/types";

export interface StoredReport {
  id: string;
  workload: Workload;
  report: Report;
  createdAt: string;
}

export interface LeadInput {
  reportId: string;
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
  /** "report" | "price_alerts" | "call" */
  intent: string;
  ipHash: string;
}

export interface LeadResult {
  id: string;
  emailStatus: "sent" | "skipped" | "failed";
}

export interface Store {
  createReport(workload: Workload, report: Report): Promise<string>;
  getReport(id: string): Promise<StoredReport | null>;
  saveLead(lead: LeadInput, emailStatus: LeadResult["emailStatus"]): Promise<string>;
  recordLlmUsage(usage: {
    inputTokens: number;
    outputTokens: number;
    costUsd: number;
  }): Promise<void>;
  todayLlmSpendUsd(): Promise<number>;
  hitRateLimit(
    bucket: string,
    windowStart: Date,
    limit: number,
  ): Promise<{ allowed: boolean; used: number }>;
  storageMode(): "postgres" | "file";
}

// ───────────────────────────────── Postgres ─────────────────────────────────

const SCHEMA = `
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
`;

let schemaReady: Promise<void> | null = null;

function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = query(SCHEMA).then(
      () => undefined,
      (error) => {
        schemaReady = null;
        throw error;
      },
    );
  }
  return schemaReady;
}

class PostgresStore implements Store {
  async createReport(workload: Workload, report: Report): Promise<string> {
    await ensureSchema();
    const id = newId();
    await query(
      `insert into reports (id, workload, report, baseline_monthly, savings_monthly)
       values ($1, $2, $3, $4, $5)`,
      [
        id,
        JSON.stringify(workload),
        JSON.stringify(report),
        report.totals.baselineMonthly,
        report.totals.savingMonthly,
      ],
    );
    return id;
  }

  async getReport(id: string): Promise<StoredReport | null> {
    await ensureSchema();
    const rows = await query<{
      id: string;
      workload: Workload;
      report: Report;
      created_at: Date;
    }>("select id, workload, report, created_at from reports where id = $1", [id]);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      workload: row.workload,
      report: row.report,
      createdAt: row.created_at.toISOString(),
    };
  }

  async saveLead(
    lead: LeadInput,
    emailStatus: LeadResult["emailStatus"],
  ): Promise<string> {
    await ensureSchema();
    const id = newId("lead");
    await query(
      `insert into leads (id, report_id, email, company, role, spend_band, intent, email_status, ip_hash)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        lead.reportId,
        lead.email,
        lead.company ?? null,
        lead.role ?? null,
        lead.spendBand ?? null,
        lead.intent,
        emailStatus,
        lead.ipHash,
      ],
    );
    return id;
  }

  async recordLlmUsage(usage: {
    inputTokens: number;
    outputTokens: number;
    costUsd: number;
  }): Promise<void> {
    await ensureSchema();
    const day = new Date().toISOString().slice(0, 10);
    await query(
      `insert into llm_usage (day, requests, input_tokens, output_tokens, cost_usd)
       values ($1, 1, $2, $3, $4)
       on conflict (day) do update set
         requests = llm_usage.requests + 1,
         input_tokens = llm_usage.input_tokens + excluded.input_tokens,
         output_tokens = llm_usage.output_tokens + excluded.output_tokens,
         cost_usd = llm_usage.cost_usd + excluded.cost_usd`,
      [day, usage.inputTokens, usage.outputTokens, usage.costUsd],
    );
  }

  async todayLlmSpendUsd(): Promise<number> {
    await ensureSchema();
    const day = new Date().toISOString().slice(0, 10);
    const rows = await query<{ cost_usd: string }>(
      "select cost_usd from llm_usage where day = $1",
      [day],
    );
    return rows[0] ? Number(rows[0].cost_usd) : 0;
  }

  async hitRateLimit(
    bucket: string,
    windowStart: Date,
    limit: number,
  ): Promise<{ allowed: boolean; used: number }> {
    await ensureSchema();
    const rows = await query<{ hits: number }>(
      `insert into rate_limits (bucket, window_start, hits)
       values ($1, $2, 1)
       on conflict (bucket, window_start) do update set hits = rate_limits.hits + 1
       returning hits`,
      [bucket, windowStart.toISOString()],
    );
    const used = rows[0]?.hits ?? 1;
    return { allowed: used <= limit, used };
  }

  storageMode(): "postgres" {
    return "postgres";
  }
}

// ───────────────────────────── File store (dev) ─────────────────────────────

interface FileShape {
  reports: StoredReport[];
  leads: Array<LeadInput & { id: string; emailStatus: string; createdAt: string }>;
  llm: Record<string, { requests: number; inputTokens: number; outputTokens: number; costUsd: number }>;
  limits: Record<string, number>;
}

const DATA_DIR = process.env.VERCEL ? "/tmp" : path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

class FileStore implements Store {
  private data: FileShape | null = null;

  private async load(): Promise<FileShape> {
    if (this.data) return this.data;
    try {
      const raw = await fs.readFile(DATA_FILE, "utf8");
      this.data = JSON.parse(raw) as FileShape;
    } catch {
      this.data = { reports: [], leads: [], llm: {}, limits: {} };
    }
    return this.data;
  }

  private async flush(): Promise<void> {
    if (!this.data) return;
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(this.data, null, 2), "utf8");
  }

  async createReport(workload: Workload, report: Report): Promise<string> {
    const data = await this.load();
    const id = newId();
    data.reports.unshift({
      id,
      workload,
      report,
      createdAt: new Date().toISOString(),
    });
    data.reports = data.reports.slice(0, 500);
    await this.flush();
    return id;
  }

  async getReport(id: string): Promise<StoredReport | null> {
    const data = await this.load();
    return data.reports.find((r) => r.id === id) ?? null;
  }

  async saveLead(
    lead: LeadInput,
    emailStatus: LeadResult["emailStatus"],
  ): Promise<string> {
    const data = await this.load();
    const id = newId("lead");
    data.leads.push({ ...lead, id, emailStatus, createdAt: new Date().toISOString() });
    await this.flush();
    return id;
  }

  async recordLlmUsage(usage: {
    inputTokens: number;
    outputTokens: number;
    costUsd: number;
  }): Promise<void> {
    const data = await this.load();
    const day = new Date().toISOString().slice(0, 10);
    const entry = (data.llm[day] ??= {
      requests: 0,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
    });
    entry.requests += 1;
    entry.inputTokens += usage.inputTokens;
    entry.outputTokens += usage.outputTokens;
    entry.costUsd += usage.costUsd;
    await this.flush();
  }

  async todayLlmSpendUsd(): Promise<number> {
    const data = await this.load();
    const day = new Date().toISOString().slice(0, 10);
    return data.llm[day]?.costUsd ?? 0;
  }

  async hitRateLimit(
    bucket: string,
    windowStart: Date,
    limit: number,
  ): Promise<{ allowed: boolean; used: number }> {
    const data = await this.load();
    const key = `${bucket}:${windowStart.toISOString()}`;
    const used = (data.limits[key] ?? 0) + 1;
    data.limits[key] = used;
    await this.flush();
    return { allowed: used <= limit, used };
  }

  storageMode(): "file" {
    return "file";
  }
}

const globalForStore = globalThis as unknown as { __downshiftStore?: Store };

export function getStore(): Store {
  if (!globalForStore.__downshiftStore) {
    globalForStore.__downshiftStore = hasDatabase()
      ? new PostgresStore()
      : new FileStore();
  }
  return globalForStore.__downshiftStore;
}

/** Exported for the health endpoint and the README's troubleshooting table. */
export function storageDescription(): string {
  if (hasDatabase()) return "postgres";
  return process.env.VERCEL
    ? "file(/tmp) — ephemeral on serverless, set DATABASE_URL"
    : "file(.data/store.json)";
}
