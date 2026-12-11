import Link from "next/link";

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2.5 text-text no-underline"
      aria-label="Downshift home"
    >
      <span
        aria-hidden="true"
        className="grid h-7 w-7 place-items-center rounded-md border border-line bg-panel-2"
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
          <path d="M2 4h5v3H2z" fill="currentColor" opacity="0.45" />
          <path d="M2 9h8v3H2z" fill="currentColor" opacity="0.75" />
          <path d="M2 14h11v2H2z" fill="#c8f751" />
        </svg>
      </span>
      <span className="text-[15px] font-semibold tracking-tight">
        downshift
        <span className="text-lime">.</span>
      </span>
    </Link>
  );
}
