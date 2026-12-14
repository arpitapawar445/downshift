const REPO = (process.env.NEXT_PUBLIC_REPO_URL ?? "").replace(/\/+$/, "");

export const SITE = {
  name: "Downshift",
  tagline: "Find out what your LLM workload should cost.",
  description:
    "Paste your LLM workload and see the cheapest models that still clear your quality bar, plus the caching, batch and routing savings you are leaving on the table. Free, no login.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  // Optional: only linked when a real repository URL is configured, so a deploy
  // never ships a dead "view the source" link.
  github: REPO,
  pricesCheckedAt: "2026-12-12",
};

export function reportUrl(id: string): string {
  return `${SITE.url}/r/${id}`;
}
