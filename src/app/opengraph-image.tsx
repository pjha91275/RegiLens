import { ImageResponse } from "next/og";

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
            "linear-gradient(135deg, #EEF2FF 0%, #F6F8FC 50%, #CCFBF1 100%)",
          color: "#0F172A",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background:
                "linear-gradient(135deg, #3730A3 0%, #4F46E5 55%, #0D9488 100%)",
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
          <span style={{ fontSize: 36, fontWeight: 700, color: "#0F172A" }}>
            RegiLens
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              display: "flex",
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.08,
            }}
          >
            <span>Indian CIN &amp; LLPIN,&nbsp;</span>
            <span style={{ color: "#4338CA" }}>decoded.</span>
          </div>
          <div
            style={{
              fontSize: 28,
              color: "#475569",
              maxWidth: 880,
              lineHeight: 1.4,
            }}
          >
            Paste a list of Corporate Identity Numbers or LLPINs to validate format,
            pinpoint exact errors, and decode every MCA segment instantly.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 14,
            padding: "18px 26px",
            borderRadius: 18,
            background: "#FFFFFF",
            border: "2px solid #E2E8F0",
            fontSize: 28,
            fontWeight: 700,
            alignSelf: "flex-start",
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
