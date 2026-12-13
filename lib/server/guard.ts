import { getStore } from "./store";

export interface LimitSpec {
  /** Stable name, e.g. "intake". */
  bucket: string;
  perHour: number;
  perDay: number;
}

export type LimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number; scope: "hour" | "day" };

function hourStart(now: Date): Date {
  const d = new Date(now);
  d.setUTCMinutes(0, 0, 0);
  return d;
}

function dayStart(now: Date): Date {
  const d = new Date(now);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/**
 * Fixed-window counters in the database. Simple, cheap, and good enough to
 * stop one visitor from burning the shared LLM budget. Documented in
 * ARCHITECTURE.md — including why we did not reach for Redis.
 */
export async function enforceLimit(
  spec: LimitSpec,
  ipHash: string,
  now = new Date(),
): Promise<LimitResult> {
  const store = getStore();

  const hour = await store.hitRateLimit(
    `${spec.bucket}:hour:${ipHash}`,
    hourStart(now),
    spec.perHour,
  );
  if (!hour.allowed) {
    const reset = new Date(hourStart(now).getTime() + 60 * 60 * 1000);
    return {
      ok: false,
      scope: "hour",
      retryAfterSeconds: Math.max(1, Math.ceil((reset.getTime() - now.getTime()) / 1000)),
    };
  }

  const day = await store.hitRateLimit(
    `${spec.bucket}:day:${ipHash}`,
    dayStart(now),
    spec.perDay,
  );
  if (!day.allowed) {
    const reset = new Date(dayStart(now).getTime() + 24 * 60 * 60 * 1000);
    return {
      ok: false,
      scope: "day",
      retryAfterSeconds: Math.max(1, Math.ceil((reset.getTime() - now.getTime()) / 1000)),
    };
  }

  return { ok: true };
}

export const LIMITS = {
  intake: { bucket: "intake", perHour: 6, perDay: 20 },
  reports: { bucket: "reports", perHour: 15, perDay: 60 },
  leads: { bucket: "leads", perHour: 5, perDay: 15 },
} satisfies Record<string, LimitSpec>;
