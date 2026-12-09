/**
 * Brand illustration: a fanned set of Nitin Dugdhalay milk pouches (pure SVG, original artwork).
 * Each pouch gently floats; a milk splash sits behind them.
 */

const DEV = "'Mukta', 'Nirmala UI', 'Mangal', sans-serif"
const W = 220, H = 330

// crimped (zig-zag) seal edge for the top/bottom of a pouch
const zigzag = (y, dir) => {
  const pts = []
  for (let x = 14, i = 0; x <= W - 14; x += 8, i++) pts.push(`${x},${y + (i % 2 ? dir * 6 : 0)}`)
  return pts.join(' ')
}

function CowHead({ x, y, s = 1, buffalo = false }) {
  const face = buffalo ? '#3f3f46' : '#fff'
  const line = buffalo ? '#18181b' : '#431407'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* horns */}
      {buffalo
        ? <path d="M-22,-14 C-44,-18 -46,4 -30,4 M22,-14 C44,-18 46,4 30,4" stroke="#a1a1aa" strokeWidth="6" fill="none" strokeLinecap="round" />
        : <path d="M-14,-20 C-20,-30 -26,-30 -28,-26 M14,-20 C20,-30 26,-30 28,-26" stroke="#d6b98c" strokeWidth="5" fill="none" strokeLinecap="round" />}
      {/* ears */}
      <ellipse cx="-27" cy="-8" rx="11" ry="6" fill={face} stroke={line} strokeWidth="2" transform="rotate(-20 -27 -8)" />
      <ellipse cx="27" cy="-8" rx="11" ry="6" fill={face} stroke={line} strokeWidth="2" transform="rotate(20 27 -8)" />
      {/* face */}
      <path d="M-18,-20 C-20,4 -16,22 0,26 C16,22 20,4 18,-20 C10,-26 -10,-26 -18,-20 Z" fill={face} stroke={line} strokeWidth="2.2" />
      {!buffalo && <path d="M-6,-22 C-14,-16 -12,-6 -4,-6 C2,-10 4,-18 -6,-22 Z" fill="#431407" />}
      {/* eyes */}
      <circle cx="-8" cy="-4" r="2.6" fill={buffalo ? '#fff' : '#431407'} />
      <circle cx="8" cy="-4" r="2.6" fill={buffalo ? '#fff' : '#431407'} />
      {/* muzzle */}
      <ellipse cx="0" cy="16" rx="13" ry="9" fill={buffalo ? '#52525b' : '#fed7aa'} stroke={line} strokeWidth="2" />
      <circle cx="-5" cy="16" r="2" fill={line} />
      <circle cx="5" cy="16" r="2" fill={line} />
    </g>
  )
}

const VARIANTS = [
  { key: 'cow',     mr: 'गाय दूध',       en: 'PASTEURISED COW MILK',     vol: '500 ml', accent: '#15803d', soft: '#dcfce7', art: 'cow' },
  { key: 'cream',   mr: 'फुल क्रीम दूध', en: 'FULL CREAM MILK',          vol: '1 L',    accent: '#a16207', soft: '#fef9c3', art: 'cream' },
  { key: 'fresh',   mr: 'ताजे दूध',      en: 'FRESH TONED MILK',         vol: '1 L',    accent: '#0369a1', soft: '#e0f2fe', art: 'hills' },
  { key: 'buffalo', mr: 'म्हैस दूध',      en: 'PASTEURISED BUFFALO MILK', vol: '500 ml', accent: '#c2410c', soft: '#ffedd5', art: 'buffalo' },
]

function Pouch({ v }) {
  const id = `p-${v.key}`
  return (
    <g>
      <defs>
        <clipPath id={`${id}-clip`}><rect x="8" y="26" width={W - 16} height={H - 52} rx="28" /></clipPath>
        {/* pillow shading: darker edges, bright highlight */}
        <linearGradient id={`${id}-shade`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".16" />
          <stop offset=".12" stopColor="#000" stopOpacity="0" />
          <stop offset=".3" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset=".85" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".2" />
        </linearGradient>
        <linearGradient id={`${id}-shadeV`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".1" />
          <stop offset=".1" stopColor="#000" stopOpacity="0" />
          <stop offset=".9" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".14" />
        </linearGradient>
      </defs>

      {/* seals */}
      <polygon points={`14,32 ${zigzag(8, -1)} ${W - 14},32`} fill="#f4f4f5" stroke="#d4d4d8" strokeWidth="1" />
      <polygon points={`14,${H - 32} ${zigzag(H - 8, 1)} ${W - 14},${H - 32}`} fill="#f4f4f5" stroke="#d4d4d8" strokeWidth="1" />

      {/* body */}
      <rect x="8" y="26" width={W - 16} height={H - 52} rx="28" fill="#fffdfa" />
      <g clipPath={`url(#${id}-clip)`}>
        {/* soft background tint */}
        <rect x="0" y="0" width={W} height={H} fill={v.soft} opacity=".55" />
        {/* faint drop pattern */}
        {[[40, 60], [180, 70], [30, 200], [190, 190], [110, 40]].map(([x, y], i) => (
          <path key={i} d={`M${x},${y - 7} C${x},${y - 7} ${x + 5},${y} ${x + 5},${y + 3} A5,5 0 1 1 ${x - 5},${y + 3} C${x - 5},${y} ${x},${y - 7} ${x},${y - 7} Z`} fill={v.accent} opacity=".08" />
        ))}

        {/* top colour band */}
        <rect x="0" y="26" width={W} height="16" fill={v.accent} />
        <rect x="0" y="42" width={W} height="3" fill="#f59e0b" />

        {/* brand block */}
        <circle cx={W / 2} cy="76" r="20" fill="#ea580c" stroke="#f59e0b" strokeWidth="2.5" />
        <text x={W / 2} y="84" textAnchor="middle" fill="#fff" fontFamily="'Playfair Display', Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="22">N</text>
        <text x={W / 2} y="122" textAnchor="middle" fill="#7c2d12" fontFamily={DEV} fontWeight="800" fontSize="22">नितीन दुग्धालय</text>
        <text x={W / 2} y="137" textAnchor="middle" fill="#7c2d12" fontWeight="700" fontSize="8.5" letterSpacing="2.6">NITIN DUGDHALAY</text>

        {/* variant ribbon */}
        <path d={`M14,150 H${W - 14} L${W - 22},168 L${W - 14},186 H14 L22,168 Z`} fill={v.accent} />
        <text x={W / 2} y="175" textAnchor="middle" fill="#fff" fontFamily={DEV} fontWeight="800" fontSize="19">{v.mr}</text>
        <text x={W / 2} y="200" textAnchor="middle" fill={v.accent} fontWeight="800" fontSize="8.5" letterSpacing="1">{v.en}</text>

        {/* bottom art */}
        {v.art === 'hills' ? (
          <g>
            <rect x="0" y="210" width={W} height="100" fill="#bae6fd" />
            <circle cx="160" cy="232" r="14" fill="#fcd34d" />
            <path d={`M0,262 C40,236 80,240 120,258 C150,244 190,240 ${W},252 V310 H0 Z`} fill="#4ade80" />
            <path d={`M0,280 C50,262 110,268 ${W},276 V310 H0 Z`} fill="#16a34a" />
          </g>
        ) : (
          <g>
            <path d={`M0,246 C50,228 110,262 ${W},236 V310 H0 Z`} fill={v.accent} />
            <path d={`M0,256 C60,240 120,270 ${W},248`} fill="none" stroke="#fff" strokeWidth="2" opacity=".6" />
            {v.art === 'cow' && <CowHead x={58} y={268} s={.72} />}
            {v.art === 'buffalo' && <CowHead x={58} y={268} s={.72} buffalo />}
            {v.art === 'cream' && (
              <g transform="translate(58 270)">
                <path d="M0,-24 C0,-24 17,-2 17,8 A17,17 0 1 1 -17,8 C-17,-2 0,-24 0,-24 Z" fill="#fcd34d" stroke="#fff" strokeWidth="2" />
                <text x="0" y="14" textAnchor="middle" fill="#7c2d12" fontWeight="900" fontSize="10">6%</text>
              </g>
            )}
          </g>
        )}

        {/* volume — on the sky for the hills design, on the colour wave for the others */}
        {v.art === 'hills' ? (
          <>
            <text x="24" y="230" fill={v.accent} fontWeight="800" fontSize="9" letterSpacing=".6">NETT VOLUME</text>
            <text x="24" y="250" fill={v.accent} fontWeight="900" fontSize="18">{v.vol}</text>
          </>
        ) : (
          <>
            <text x="104" y="272" fill="#fff" fontWeight="800" fontSize="9" letterSpacing=".6">NETT VOLUME</text>
            <text x="104" y="292" fill="#fff" fontWeight="900" fontSize="18">{v.vol}</text>
          </>
        )}

        {/* pillow shading on top of the print */}
        <rect x="0" y="0" width={W} height={H} fill={`url(#${id}-shade)`} />
        <rect x="0" y="0" width={W} height={H} fill={`url(#${id}-shadeV)`} />
      </g>
      <rect x="8" y="26" width={W - 16} height={H - 52} rx="28" fill="none" stroke="#e4e4e7" strokeWidth="1.2" />
    </g>
  )
}

// fan layout: [variant index, x, y, rotate, scale] — drawn back to front
const LAYOUT = [
  [0, 18, 92, -11, .9],
  [3, 524, 92, 11, .9],
  [1, 182, 52, -4, 1],
  [2, 362, 52, 4, 1],
]

export default function HeroPouches() {
  return (
    <div className="hpo" style={{ position: 'relative', width: '100%', maxWidth: 860, margin: '0 auto' }}>
      <style>{`
        .hpo-float { transform-box: fill-box; transform-origin: center; animation: hpo-float 6s ease-in-out infinite; }
        .hpo-glow  { animation: hpo-glow 8s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
        .hpo-drop  { animation: hpo-drop 3.5s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
        @keyframes hpo-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
        @keyframes hpo-glow  { 0%, 100% { transform: scale(1); opacity: .8; } 50% { transform: scale(1.06); opacity: 1; } }
        @keyframes hpo-drop  { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-8px) scale(1.08); } }
        @media (prefers-reduced-motion: reduce) { .hpo-float, .hpo-glow, .hpo-drop { animation: none !important; } }
      `}</style>

      {/* brand tagline above the pouches */}
      <div className="text-center mb-2" style={{ fontFamily: DEV, fontWeight: 700, fontSize: 22, color: '#ea580c', letterSpacing: .3 }}>
        प्रत्येक थेंबात शुद्धता
        <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontStyle: 'italic', fontWeight: 600, fontSize: 14, color: '#a08a7a' }}>Purity in every drop</div>
      </div>

      <svg viewBox="-24 36 808 424" width="100%" role="img" aria-label="Nitin Dugdhalay milk pouches: cow milk, full cream milk, fresh milk and buffalo milk">
        <defs>
          <radialGradient id="hpo-bg" cx="50%" cy="55%" r="50%">
            <stop offset="0" stopColor="#fde68a" stopOpacity=".9" />
            <stop offset=".6" stopColor="#fde68a" stopOpacity=".25" />
            <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
          <filter id="hpo-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#2a1205" floodOpacity=".22" />
          </filter>
        </defs>

        <ellipse className="hpo-glow" cx="380" cy="250" rx="360" ry="210" fill="url(#hpo-bg)" />

        {/* milk splash behind */}
        <g fill="#fff" opacity=".95">
          <path d="M150,410 C190,360 250,392 290,350 C320,382 360,340 390,372 C420,336 470,378 500,348 C540,392 590,360 620,410 Z" />
          <circle className="hpo-drop" cx="230" cy="338" r="9" />
          <circle className="hpo-drop" cx="540" cy="330" r="7" style={{ animationDelay: '1.2s' }} />
          <circle className="hpo-drop" cx="385" cy="318" r="6" style={{ animationDelay: '2.1s' }} />
        </g>
        <ellipse cx="385" cy="440" rx="300" ry="16" fill="#2a1205" opacity=".08" />

        {LAYOUT.map(([vi, x, y, r, s], i) => (
          <g key={vi} transform={`translate(${x} ${y}) rotate(${r} ${W / 2} ${H / 2}) scale(${s})`}>
            <g className="hpo-float" style={{ animationDelay: `${i * 0.8}s` }} filter="url(#hpo-shadow)">
              <Pouch v={VARIANTS[vi]} />
            </g>
          </g>
        ))}
      </svg>
    </div>
  )
}
