const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const usdPreciseFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Round, readable money. Large numbers keep cents off the screen. */
export function usd(value: number): string {
  if (!Number.isFinite(value)) return "$0";
  if (Math.abs(value) >= 100) return usdFormatter.format(value);
  if (Math.abs(value) >= 1) return usdPreciseFormatter.format(value);
  if (value === 0) return "$0";
  return `$${value.toFixed(value >= 0.01 ? 3 : 4)}`;
}

/** Compact money for chart labels: $4.2k, $1.1M. */
export function usdCompact(value: number): string {
  if (!Number.isFinite(value) || value === 0) return "$0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 10_000) return `$${Math.round(value / 1000)}k`;
  if (abs >= 1_000) return `$${(value / 1000).toFixed(1)}k`;
  return usd(value);
}

export function pct(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "0%";
  return `${value.toFixed(digits)}%`;
}

export function num(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

/** 1.2M, 40k, 850 — for workload volumes. */
export function compactNum(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  return String(Math.round(value));
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return count === 1 ? one : many;
}
