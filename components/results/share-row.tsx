"use client";

import { useState } from "react";

export function ShareRow({ url, savingsLabel }: { url: string; savingsLabel: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Downshift: ${savingsLabel} of LLM savings`,
          url,
        });
        return;
      } catch {
        // User cancelled — fall through to copy.
      }
    }
    await copy();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="share-url" className="sr-only">
        Public link to this report
      </label>
      <input
        id="share-url"
        readOnly
        value={url}
        className="field num max-w-[22rem] flex-1 !text-[12px]"
        onFocus={(event) => event.currentTarget.select()}
      />
      <button type="button" onClick={share} className="btn btn-ghost !py-2 text-[13px]">
        {copied ? "Copied" : "Share"}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Link copied to clipboard" : ""}
      </span>
    </div>
  );
}
