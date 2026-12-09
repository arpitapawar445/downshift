export const SITE = {
  name: "Downshift",
  tagline: "Find out what your LLM workload should cost.",
  description:
    "Paste your LLM workload and see the cheapest models that still clear your quality bar, plus the caching, batch and routing savings you are leaving on the table. Free, no login.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  github: "https://github.com/meterline/downshift",
  pricesCheckedAt: "2026-12-12",
};

export function reportUrl(id: string): string {
  return `${SITE.url}/r/${id}`;
}
