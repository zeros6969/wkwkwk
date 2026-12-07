import { ImageResponse } from "next/og";

export const alt = "Qorvant — Markets are not deterministic.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  const lines = Array.from({ length: 22 }, (_, i) => i);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#101310", color: "#E9EAE0", padding: 64, position: "relative", fontFamily: "sans-serif" }}>
        {lines.map((i) => (
          <div key={`v${i}`} style={{ position: "absolute", left: 600 + i * 28, top: 0, width: 1, height: 630, background: "#1d231d" }} />
        ))}
        {lines.map((i) => (
          <div key={`h${i}`} style={{ position: "absolute", left: 600, top: i * 30, width: 600, height: 1, background: "#1d231d" }} />
        ))}
        <svg width="560" height="500" viewBox="0 0 560 500" style={{ position: "absolute", right: 40, top: 70 }}>
          <path d="M20 250 C 140 240, 220 180, 540 60" stroke="#D2F5A3" strokeWidth="2" fill="none" strokeDasharray="8 6" />
          <path d="M20 250 C 140 250, 260 240, 540 230" stroke="#D2F5A3" strokeWidth="3" fill="none" />
          <path d="M20 250 C 140 262, 220 330, 540 440" stroke="#D2F5A3" strokeWidth="2" fill="none" strokeDasharray="8 6" />
          <path d="M20 250 L120 236 L200 262 L280 210 L360 230 L440 170 L540 150" stroke="#E9EAE0" strokeWidth="1.5" fill="none" />
          <path d="M200 262 L280 300 L360 280 L440 330 L540 310" stroke="#E9EAE0" strokeWidth="1.5" fill="none" />
          <rect x="15" y="245" width="10" height="10" fill="#101310" stroke="#D2F5A3" strokeWidth="2" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%", width: 640 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="44" height="44" viewBox="0 0 32 32">
              <circle cx="13" cy="13" r="9.25" stroke="#D2F5A3" strokeWidth="1.75" fill="none" />
              <circle cx="13" cy="13" r="1.75" fill="#D2F5A3" />
              <path d="M19.6 19.6 L23.5 23.5 L30 23.5 M23.5 23.5 L28.6 28.6" stroke="#D2F5A3" strokeWidth="1.75" fill="none" />
            </svg>
            <div style={{ fontSize: 28, letterSpacing: 8 }}>QORVANT</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 18, letterSpacing: 3, color: "#D2F5A3" }}>QUANTITATIVE INTELLIGENCE INFRASTRUCTURE</div>
            <div style={{ fontSize: 72, lineHeight: 1.0, marginTop: 24, letterSpacing: -2 }}>Markets are not deterministic.</div>
            <div style={{ fontSize: 40, color: "#899486", marginTop: 16 }}>Neither is intelligence.</div>
          </div>
          <div style={{ fontSize: 18, color: "#899486" }}>Beyond the single outcome.</div>
        </div>
      </div>
    ),
    size,
  );
}
