import Link from "next/link";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-5">
        <div className="flex items-center gap-3">
          <Wordmark />
          <span className="hidden text-[11px] uppercase tracking-[0.16em] text-faint sm:inline">
            a Meterline tool
          </span>
        </div>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm">
          <Link
            href="/methodology"
            className="rounded-full px-3 py-1.5 text-muted transition-colors hover:bg-panel-2 hover:text-text"
          >
            Methodology
          </Link>
          <Link
            href="/"
            className="btn btn-primary !px-4 !py-1.5 text-[13px]"
          >
            Cost my workload
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line/70 py-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Wordmark />
          <span className="hidden sm:inline">
            Prices checked 12 Dec 2026 · list prices only
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/methodology" className="hover:text-text">
            How the maths works
          </Link>
          <a href="https://meterline.example/pricing" className="hover:text-text">
            Meterline capacity
          </a>
          <span>No accounts. No cookies for tracking.</span>
        </div>
      </div>
    </footer>
  );
}
