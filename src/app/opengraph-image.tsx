import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "RegiLens — Indian CIN & LLPIN Checker";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background:
            "radial-gradient(circle at 85% 15%, #CCFBF1 0%, #EEF2FF 40%, #F6F8FC 100%)",
          fontFamily: "sans-serif",
          color: "#0F172A",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "linear-gradient(135deg, #3730A3 0%, #4F46E5 55%, #0D9488 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                background: "#FFFFFF",
                transform: "rotate(45deg)",
              }}
            />
          </div>
          <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>
            RegiLens
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
            Indian CIN & LLPIN,{" "}
            <span style={{ color: "#4338CA" }}>decoded.</span>
          </div>
          <div style={{ fontSize: 28, color: "#475569", maxWidth: 820, lineHeight: 1.4 }}>
            Paste a list of Corporate Identity Numbers or LLPINs to validate format,
            pinpoint exact errors, and decode every MCA segment instantly.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 12,
            padding: 18,
            borderRadius: 18,
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            fontSize: 26,
            fontFamily: "monospace",
            fontWeight: 700,
          }}
        >
          <span style={{ color: "#4338CA" }}>L</span>
          <span style={{ color: "#0F766E" }}>17110</span>
          <span style={{ color: "#2563EB" }}>MH</span>
          <span style={{ color: "#B45309" }}>1973</span>
          <span style={{ color: "#6D28D9" }}>PLC</span>
          <span style={{ color: "#334155" }}>019786</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
