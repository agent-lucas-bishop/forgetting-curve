interface Props {
  immediateTotal: number
  delayedReinforced: number
  delayedNotReinforced: number
  delayMinutes: number
  totalWords: number
}

export default function ForgettingCurve({ immediateTotal, delayedReinforced, delayedNotReinforced, delayMinutes, totalWords }: Props) {
  const W = 600, H = 340, pad = { t: 30, r: 30, b: 50, l: 55 }
  const cw = W - pad.l - pad.r, ch = H - pad.t - pad.b

  // Ebbinghaus: R = e^(-t/S), S varies
  const curve = (S: number) => {
    const pts: [number, number][] = []
    for (let t = 0; t <= 60; t += 0.5) {
      const r = Math.exp(-t / S)
      pts.push([pad.l + (t / 60) * cw, pad.t + (1 - r) * ch])
    }
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  }

  const tx = (t: number) => pad.l + (t / 60) * cw
  const ty = (pct: number) => pad.t + (1 - pct) * ch

  const immPct = immediateTotal / totalWords
  const delRPct = delayedReinforced / (totalWords / 2)
  const delNPct = delayedNotReinforced / (totalWords / 2)

  // hand-drawn wobble
  const wobble = (d: string) => d // keep clean for now

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 600, display: 'block', margin: '0 auto' }}>
      {/* grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map(v => (
        <g key={v}>
          <line x1={pad.l} y1={ty(v)} x2={W - pad.r} y2={ty(v)} stroke="rgba(180,200,220,0.3)" strokeWidth={1} />
          <text x={pad.l - 8} y={ty(v) + 4} textAnchor="end" fontSize={12} fill="#999">{Math.round(v * 100)}%</text>
        </g>
      ))}
      {[0, 5, 10, 20, 30, 60].map(t => (
        <g key={t}>
          <line x1={tx(t)} y1={pad.t} x2={tx(t)} y2={H - pad.b} stroke="rgba(180,200,220,0.2)" strokeWidth={1} />
          <text x={tx(t)} y={H - pad.b + 18} textAnchor="middle" fontSize={12} fill="#999">{t}m</text>
        </g>
      ))}

      {/* theoretical curves */}
      <path d={wobble(curve(12))} fill="none" stroke="rgba(139,139,139,0.3)" strokeWidth={2} strokeDasharray="6 4" />
      <text x={W - pad.r - 2} y={ty(Math.exp(-60 / 12)) - 6} fontSize={11} fill="#aaa" textAnchor="end">theoretical</text>

      {/* reinforced curve (higher retention) */}
      <path d={wobble(curve(30))} fill="none" stroke="rgba(232,113,58,0.25)" strokeWidth={2} strokeDasharray="4 3" />

      {/* axes */}
      <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} stroke="#2d2d2d" strokeWidth={1.5} />
      <line x1={pad.l} y1={H - pad.b} x2={W - pad.r} y2={H - pad.b} stroke="#2d2d2d" strokeWidth={1.5} />
      <text x={pad.l + cw / 2} y={H - 5} textAnchor="middle" fontSize={14} fill="#666">Time since study</text>
      <text x={14} y={pad.t + ch / 2} textAnchor="middle" fontSize={14} fill="#666" transform={`rotate(-90,14,${pad.t + ch / 2})`}>Retention</text>

      {/* data points - immediate */}
      <circle cx={tx(0)} cy={ty(immPct)} r={7} fill="#e8713a" stroke="#fff" strokeWidth={2} />
      <text x={tx(0) + 12} y={ty(immPct) + 4} fontSize={13} fill="#e8713a" fontWeight={600}>{Math.round(immPct * 100)}%</text>

      {/* data points - delayed reinforced */}
      <circle cx={tx(delayMinutes)} cy={ty(delRPct)} r={7} fill="#e8713a" stroke="#fff" strokeWidth={2} />
      <text x={tx(delayMinutes) + 12} y={ty(delRPct) - 2} fontSize={12} fill="#e8713a">reinforced {Math.round(delRPct * 100)}%</text>

      {/* data points - delayed not reinforced */}
      <circle cx={tx(delayMinutes)} cy={ty(delNPct)} r={7} fill="#8b8b8b" stroke="#fff" strokeWidth={2} />
      <text x={tx(delayMinutes) + 12} y={ty(delNPct) + 14} fontSize={12} fill="#8b8b8b">unreinforced {Math.round(delNPct * 100)}%</text>

      {/* connecting lines */}
      <line x1={tx(0)} y1={ty(immPct)} x2={tx(delayMinutes)} y2={ty(delRPct)} stroke="#e8713a" strokeWidth={1.5} strokeDasharray="4 2" />
      <line x1={tx(0)} y1={ty(immPct)} x2={tx(delayMinutes)} y2={ty(delNPct)} stroke="#8b8b8b" strokeWidth={1.5} strokeDasharray="4 2" />
    </svg>
  )
}
