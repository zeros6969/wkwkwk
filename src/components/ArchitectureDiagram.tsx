/** Market Data → Normalization → Engines → Intelligence → Terminal / API / SDK */
export function ArchitectureDiagram() {
  const stages = [
    { x: 10, title: "MARKET DATA", lines: ["perp venues", "AMM pools", "lending markets", "RPC state"], status: "1 of 4 live" },
    { x: 190, title: "NORMALIZATION", lines: ["schema validation", "units · decimals", "timestamps", "staleness flags"], status: "implemented" },
    { x: 370, title: "COMPUTATIONAL ENGINES", lines: ["probability", "liquidity", "contagion", "optimisation"], status: "implemented" },
    { x: 550, title: "INTELLIGENCE LAYER", lines: ["risk metrics", "regimes", "scenarios", "reports"], status: "partial" },
  ];
  const outs = [
    { y: 36, label: "RESEARCH TERMINAL", status: "live" },
    { y: 104, label: "HTTP API", status: "partial" },
    { y: 172, label: "SDK", status: "planned" },
  ];
  return (
    <svg viewBox="0 0 900 250" className="h-auto w-full" role="img" aria-labelledby="arch-title arch-desc">
      <title id="arch-title">Qorvant system architecture</title>
      <desc id="arch-desc">Market data flows into a normalization layer, then into computational engines, then into an intelligence layer, which serves the research terminal, an HTTP API, and a planned SDK.</desc>
      <defs>
        <marker id="arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L8 4 L0 8" fill="none" stroke="#899486" strokeWidth="1" />
        </marker>
        <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" stroke="#30382E" strokeWidth="1" />
        </pattern>
      </defs>
      {stages.map((s, i) => (
        <g key={s.title} fontFamily="IBM Plex Mono, monospace">
          <rect x={s.x} y={20} width={150} height={190} fill="#101310" stroke="#30382E" />
          <rect x={s.x} y={20} width={150} height={26} fill={i === 2 ? "#D2F5A3" : "#171C17"} stroke="#30382E" />
          <text x={s.x + 10} y={37} fontSize="9.5" letterSpacing="0.08em" fill={i === 2 ? "#101310" : "#E9EAE0"}>
            {String(i + 1).padStart(2, "0")} {s.title}
          </text>
          {s.lines.map((l, j) => (
            <g key={l}>
              <line x1={s.x + 10} x2={s.x + 16} y1={68 + j * 26} y2={68 + j * 26} stroke="#899486" />
              <text x={s.x + 22} y={71 + j * 26} fontSize="10.5" fill="#C3C7BA">
                {l}
              </text>
            </g>
          ))}
          <line x1={s.x} x2={s.x + 150} y1={182} y2={182} stroke="#30382E" />
          <text x={s.x + 10} y={199} fontSize="9" fill="#899486" letterSpacing="0.06em">
            {s.status.toUpperCase()}
          </text>
          {i < stages.length - 1 && <line x1={s.x + 150} x2={s.x + 180} y1={115} y2={115} stroke="#899486" markerEnd="url(#arr)" />}
        </g>
      ))}
      <path d="M700 115 H730 V54 H752 M730 115 H752 M730 115 V190 H752" fill="none" stroke="#899486" />
      {outs.map((o) => (
        <g key={o.label} fontFamily="IBM Plex Mono, monospace">
          <rect x={752} y={o.y} width={138} height={36} fill={o.status === "planned" ? "url(#hatch)" : "#101310"} stroke={o.status === "live" ? "#D2F5A3" : "#30382E"} />
          <text x={762} y={o.y + 16} fontSize="9.5" fill="#E9EAE0" letterSpacing="0.06em">
            {o.label}
          </text>
          <text x={762} y={o.y + 29} fontSize="8.5" fill={o.status === "live" ? "#D2F5A3" : "#899486"}>
            {o.status.toUpperCase()}
          </text>
        </g>
      ))}
      <text x={10} y={240} fontFamily="IBM Plex Mono, monospace" fontSize="9" fill="#899486" letterSpacing="0.06em">
        FIG. 03 — DATA FLOW. SOLID = IMPLEMENTED · HATCHED = PLANNED
      </text>
    </svg>
  );
}
