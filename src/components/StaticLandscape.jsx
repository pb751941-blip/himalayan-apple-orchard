import { mulberry32 } from '../lib/math'

/** Painted fallback of the orchard — shown before WebGL is ready, or if it is unavailable. */
export function StaticLandscape({ className = '' }) {
  const rng = mulberry32(4)
  const trees = []
  for (let row = 0; row < 4; row++) {
    const y = 610 + row * 70
    const s = 0.55 + row * 0.28
    for (let x = -40 + (row % 2) * 60; x < 1640; x += 120 + row * 40) {
      trees.push({ x: x + rng() * 30, y, s, apples: Array.from({ length: 7 }, () => [rng() * 70 - 35, rng() * 40 - 30]) })
    }
  }
  return (
    <svg className={className} viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Painted view of an apple orchard below snowy Himalayan peaks">
      <defs>
        <linearGradient id="sl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fb2d8" />
          <stop offset="0.55" stopColor="#cfe1e8" />
          <stop offset="1" stopColor="#f2e6cf" />
        </linearGradient>
        <linearGradient id="sl-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fb4c4" /><stop offset="1" stopColor="#b9cad3" />
        </linearGradient>
        <linearGradient id="sl-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d7466" /><stop offset="1" stopColor="#3d5a44" />
        </linearGradient>
        <linearGradient id="sl-field" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7ea345" /><stop offset="1" stopColor="#4c7a2c" />
        </linearGradient>
        <radialGradient id="sl-sun" cx="0.72" cy="0.22" r="0.35">
          <stop offset="0" stopColor="#fff6dc" stopOpacity="0.95" /><stop offset="1" stopColor="#fff6dc" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#sl-sky)" />
      <rect width="1600" height="1000" fill="url(#sl-sun)" />
      <path d="M0 520 L140 330 L230 400 L380 210 L470 300 L600 160 L720 290 L860 180 L990 320 L1120 200 L1260 330 L1400 230 L1600 380 L1600 620 L0 620Z" fill="url(#sl-far)" />
      <path d="M380 210 L430 265 L410 262 L392 280 L372 255 L345 258Z M600 160 L655 225 L630 220 L612 240 L590 214 L560 215Z M860 180 L905 230 L885 228 L866 246 L848 222 L822 226Z M1120 200 L1165 250 L1140 246 L1124 262 L1104 240 L1082 244Z" fill="#f7f9fb" />
      <path d="M0 600 L180 470 L330 540 L520 430 L700 520 L880 450 L1080 540 L1260 460 L1450 530 L1600 480 L1600 700 L0 700Z" fill="url(#sl-mid)" />
      <path d="M0 640 Q400 560 800 610 T1600 600 L1600 1000 L0 1000Z" fill="url(#sl-field)" />
      {trees.map((t, i) => (
        <g key={i} transform={`translate(${t.x} ${t.y}) scale(${t.s})`}>
          <rect x="-5" y="0" width="10" height="46" rx="3" fill="#5a4030" />
          <ellipse cx="0" cy="-12" rx="58" ry="44" fill="#3e6b2c" />
          <ellipse cx="-14" cy="-24" rx="34" ry="26" fill="#5b8a37" />
          {t.apples.map(([ax, ay], j) => <circle key={j} cx={ax} cy={ay - 8} r="5.5" fill="#b3141c" />)}
        </g>
      ))}
    </svg>
  )
}
