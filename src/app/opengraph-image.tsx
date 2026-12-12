import { ImageResponse } from "next/og";

export const alt = "Fluentio — Language exam preparation for JLPT, DELE and DALF";
export const size = { width: 1200, height: 630 };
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
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0b2c2a 0%, #0e3835 55%, #115e59 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "46px",
              height: "46px",
              borderRadius: "12px 12px 12px 4px",
              background: "#14b8a6",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 800,
              color: "#0b2c2a",
            }}
          >
            F
          </div>
          <span style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.03em" }}>
            Fluentio
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "900px" }}>
          <span
            style={{
              fontSize: "18px",
              fontWeight: 700,
              letterSpacing: "0.1em",
              color: "#5eead4",
              textTransform: "uppercase",
            }}
          >
            JLPT · DELE · DALF PREPARATION
          </span>
          <div style={{ fontSize: "64px", fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.04em" }}>
            Your journey to language mastery starts here.
          </div>
          <div style={{ fontSize: "26px", color: "#cbd5e1", lineHeight: 1.4 }}>
            Backward-scheduled study plans, original exam practice, soft native audio, and AI role-play tutoring.
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px" }}>
          {["JLPT N5–N1", "DELE A1–C2", "DALF C1–C2"].map((tag) => (
            <div
              key={tag}
              style={{
                padding: "10px 20px",
                borderRadius: "999px",
                border: "1px solid rgba(94, 234, 212, 0.35)",
                background: "rgba(255, 255, 255, 0.08)",
                fontSize: "20px",
                fontWeight: 600,
                color: "#ccfbf1",
              }}
            >
              {tag}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
