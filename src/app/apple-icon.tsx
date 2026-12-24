import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #3730A3 0%, #4F46E5 55%, #0D9488 100%)",
          borderRadius: 40,
        }}
      >
        <div
          style={{
            width: 84,
            height: 84,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 18,
            background: "rgba(255,255,255,0.95)",
            transform: "rotate(45deg)",
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 999,
              background: "#3730A3",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
