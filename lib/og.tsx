import { PROVIDERS } from "./engine/models";

/**
 * Shared Open Graph card. One design, two routes (/r/[id] and /example), so a
 * screenshot of a shared link always looks like the product.
 *
 * Satori (behind next/og) only understands a subset of CSS. Solid colours and
 * absolutely-positioned circles are enough for the glow, and they render
 * identically on every provider.
 */
export function OgTemplate({
  number,
  caption,
  highlight,
}: {
  number: string;
  caption: string;
  highlight: boolean;
}) {
  const footerNote = `Free LLM cost audit · ${
    Object.keys(PROVIDERS).length
  } providers · no login`;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#07080b",
        padding: "64px 72px",
        color: "#e9ebf1",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -260,
          right: -180,
          width: 760,
          height: 760,
          borderRadius: 9999,
          backgroundColor: "rgba(200,247,81,0.13)",
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -120,
          right: 140,
          width: 380,
          height: 380,
          borderRadius: 9999,
          backgroundColor: "rgba(120,160,255,0.07)",
          display: "flex",
        }}
      />

      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            backgroundColor: "#14171f",
            border: "1px solid #22262f",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 3,
            padding: 8,
          }}
        >
          <div style={{ height: 3, width: 10, backgroundColor: "#6e7687" }} />
          <div style={{ height: 3, width: 14, backgroundColor: "#9aa2b4" }} />
          <div style={{ height: 3, width: 18, backgroundColor: "#c8f751" }} />
        </div>
        <div
          style={{
            fontSize: 26,
            fontWeight: 600,
            letterSpacing: -0.5,
            display: "flex",
          }}
        >
          downshift<span style={{ color: "#c8f751" }}>.</span>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
          <div
            style={{
              fontSize: 160,
              fontWeight: 700,
              letterSpacing: -8,
              lineHeight: 1,
              color: highlight ? "#c8f751" : "#e9ebf1",
            }}
          >
            {number}
          </div>
          <div style={{ fontSize: 40, color: "#9aa2b4", letterSpacing: -1 }}>
            /month
          </div>
        </div>
        <div style={{ marginTop: 10, fontSize: 30, color: "#9aa2b4" }}>{caption}</div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid #22262f",
          paddingTop: 24,
          fontSize: 22,
          color: "#6e7687",
        }}
      >
        <div>{footerNote}</div>
        <div style={{ color: "#9aa2b4" }}>downshift.app</div>
      </div>
    </div>
  );
}
