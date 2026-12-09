import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Downshift — what your LLM workload should cost",
    template: "%s · Downshift",
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [
    "LLM cost calculator",
    "OpenAI pricing",
    "Anthropic pricing",
    "Gemini pricing",
    "prompt caching savings",
    "batch API discount",
    "model routing",
  ],
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: "Downshift — what your LLM workload should cost",
    description: SITE.description,
    url: SITE.url,
  },
  twitter: {
    card: "summary_large_image",
    title: "Downshift — what your LLM workload should cost",
    description: SITE.description,
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#07080b",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
