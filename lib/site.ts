const REPO = (
  process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/arpitapawar445/downshift"
).replace(/\/+$/, "");

export const SITE = {
  name: "Downshift",
  tagline: "Find out what your LLM workload should cost.",
  description:
    "Paste your LLM workload and see the cheapest models that still clear your quality bar, plus the caching, batch and routing savings you are leaving on the table. Free, no login.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  // Defaults to the submission repository; override with NEXT_PUBLIC_REPO_URL.
  // Links render only while this is non-empty.
  github: REPO,
  pricesCheckedAt: "2026-12-12",
};

export function reportUrl(id: string): string {
  return `${SITE.url}/r/${id}`;
}
