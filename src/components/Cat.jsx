import { useEffect } from 'react'
import { applyPalette } from '../lib/palette'

export const CAT_COLORS = [
  { name: 'Ginger', value: '#f4a259' },
  { name: 'Grey', value: '#b8c0cc' },
  { name: 'Cream', value: '#f3e2c7' },
  { name: 'Midnight', value: '#4a4a55' },
]

export const ACCESSORIES = ['None', 'Bow', 'Party hat', 'Glasses']

// Blend a hex colour toward another colour (0 = unchanged, 1 = fully other)
function mix(hex, other, amount) {
  const a = parseInt(hex.slice(1), 16)
  const b = parseInt(other.slice(1), 16)

  const channel = (shift) => {
    const from = (a >> shift) & 255
    const to = (b >> shift) & 255
    return Math.round(from + (to - from) * amount)
  }

  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`
}

const HEAD =
  'M41 76 C40 40 70 17 100 17 C130 17 160 40 159 76 C159 96 135 102 100 102 C65 102 41 96 41 76 Z'
const MUZZLE =
  'M100 68 Q72 72 70 88 Q71 96 84 104 L116 104 Q129 96 130 88 Q128 72 100 68 Z'
const LEFT_EAR = 'M45.6 51.6 Q44 22 50 8 Q66 12 78 21.2'
const RIGHT_EAR = 'M154.4 51.6 Q156 22 150 8 Q134 12 122 21.2'
const LEG = 'M0 0 L0 52 Q0 59 7.5 59 Q15 59 15 52 L15 0'

function Eyes({ mood, ink, dark }) {
  const line = {
    stroke: ink,
    strokeWidth: 3.5,
    fill: 'none',
    strokeLinecap: 'round',
  }

  if (mood === 'sleeping') {
    return (
      <>
        <path d="M68 64 Q77 72 86 64" {...line} />
        <path d="M114 64 Q123 72 132 64" {...line} />
      </>
    )
  }

  if (mood === 'happy') {
    return (
      <>
        <path d="M68 67 Q77 56 86 67" {...line} />
        <path d="M114 67 Q123 56 132 67" {...line} />
        <circle cx="58" cy="78" r="5.5" fill="#f6b8c4" opacity="0.75" />
        <circle cx="142" cy="78" r="5.5" fill="#f6b8c4" opacity="0.75" />
      </>
    )
  }

  const cranky = mood === 'cranky'
  const r = cranky ? 7 : 9.5
  const y = cranky ? 65 : 63

  return (
    <>
      {[77, 123].map((x) => (
        <g key={x}>
          <circle
            cx={x}
            cy={y}
            r={r}
            fill="#3b2416"
            stroke={dark ? '#f1f1f6' : 'none'}
            strokeWidth="1.5"
          />
          <ellipse
            cx={x}
            cy={y + r * 0.55}
            rx={r * 0.65}
            ry={r * 0.38}
            fill="#b87a45"
            opacity="0.7"
          />
          <circle cx={x + 3.2} cy={y - 4} r={r * 0.31} fill="#ffffff" />
          <circle cx={x - 3} cy={y + 4} r={r * 0.16} fill="#ffffff" />
        </g>
      ))}

      {cranky && (
        <>
          <path d="M63 50 L90 61" {...line} />
          <path d="M137 50 L110 61" {...line} />
        </>
      )}
    </>
  )
}

function Mouth({ mood, outline }) {
  const line = {
    stroke: outline,
    strokeWidth: 2.6,
    fill: 'none',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }

  if (mood === 'cranky') {
    return (
      <>
        <ellipse
          cx="100"
          cy="88"
          rx="8.5"
          ry="7.5"
          fill="#7a2230"
          stroke={outline}
          strokeWidth="2"
        />
        <ellipse cx="100" cy="92" rx="4.5" ry="2.8" fill="#f08aa0" />
      </>
    )
  }

  if (mood === 'happy') {
    return <path d="M88 80 Q100 98 112 80 Z" {...line} fill="#7a2230" />
  }

  return (
    <path
      d="M100 80 L100 82 M87 82 Q93.5 90 100 82 Q106.5 90 113 82"
      {...line}
    />
  )
}

function Accessory({ type, ink, outline }) {
  if (type === 'Bow') {
    return (
      <g stroke={outline} strokeWidth="2" strokeLinejoin="round">
        <polygon points="100,16 80,5 80,27" fill="#e86a92" />
        <polygon points="100,16 120,5 120,27" fill="#e86a92" />
        <circle cx="100" cy="16" r="6" fill="#c94d78" />
      </g>
    )
  }

  if (type === 'Party hat') {
    return (
      <g stroke={outline} strokeWidth="2.5" strokeLinejoin="round">
        <polygon points="84,28 100,-4 116,28" fill="#6aa9f0" />
        <circle cx="100" cy="-4" r="5" fill="#ffffff" />
      </g>
    )
  }

  if (type === 'Glasses') {
    return (
      <g
        stroke={ink}
        strokeWidth="3"
        fill="rgba(255,255,255,0.25)"
        strokeLinecap="round"
      >
        <circle cx="77" cy="63" r="14" />
        <circle cx="123" cy="63" r="14" />
        <path d="M91 63 L109 63" fill="none" />
        <path d="M63 61 L53 57" fill="none" />
        <path d="M137 61 L147 57" fill="none" />
      </g>
    )
  }

  return null
}

function Cat({ mood, color, accessory, name, bubble }) {
  useEffect(() => {
    applyPalette(color)
  }, [color])

  const dark = color === '#4a4a55'
  const outline = mix(color, '#000000', 0.6)
  const stripe = mix(color, '#000000', 0.25)
  const chest = mix(color, '#ffffff', 0.7)
  const innerEar = mix(color, '#e0607a', 0.55)
  const ink = dark ? '#f1f1f6' : outline

  const stripeLine = {
    stroke: stripe,
    strokeWidth: 4.5,
    strokeLinecap: 'round',
    fill: 'none',
  }
  const body = { fill: color, stroke: outline, strokeWidth: 3 }
  const paw = { fill: chest, stroke: outline, strokeWidth: 3 }

  const animation =
    mood === 'cranky'
      ? 'animate-shake'
      : mood === 'sleeping'
        ? 'animate-breathe'
        : mood === 'happy'
          ? 'animate-hop'
          : ''

  return (
    <div className="relative mx-auto w-48 pt-6">
      {bubble && (
        <p className="absolute top-0 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-slate-800 border border-slate-700 rounded-full px-4 py-1 text-sm font-bold">
          {bubble}
        </p>
      )}

      {mood === 'sleeping' &&
        ['z', 'Z', 'z'].map((letter, index) => (
          <span
            key={index}
            className="absolute right-2 top-12 font-bold text-slate-400 animate-float-z"
            style={{ animationDelay: `${index * 0.9}s` }}
          >
            {letter}
          </span>
        ))}

      <svg
        viewBox="0 -10 200 200"
        role="img"
        aria-label={`${name} the cat is ${mood}`}
        className={`w-full origin-bottom ${animation}`}
      >
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* tail */}
          <path
            d="M144 168 Q188 176 183 138"
            fill="none"
            stroke={outline}
            strokeWidth="14"
          />
          <path
            d="M144 168 Q188 176 183 138"
            fill="none"
            stroke={color}
            strokeWidth="9"
          />

          {/* torso */}
          <path
            d="M74 92 Q70 120 62 150 Q58 172 76 176 L124 176 Q142 172 138 150 Q130 120 126 92 Z"
            {...body}
          />

          {/* haunches and hind paws */}
          <ellipse cx="62" cy="148" rx="17" ry="22" {...body} />
          <ellipse cx="138" cy="148" rx="17" ry="22" {...body} />
          <path d="M48 140 L59 143" {...stripeLine} />
          <path d="M47 153 L58 155" {...stripeLine} />
          <path d="M152 140 L141 143" {...stripeLine} />
          <path d="M153 153 L142 155" {...stripeLine} />
          <ellipse cx="58" cy="172" rx="11" ry="7" {...paw} />
          <ellipse cx="142" cy="172" rx="11" ry="7" {...paw} />
          <path
            d="M54 169 L54 175 M61 169 L61 175 M139 169 L139 175 M146 169 L146 175"
            fill="none"
            stroke={outline}
            strokeWidth="1.6"
          />

          {/* chest bib */}
          <path
            d="M84 98 L116 98 Q114 126 106 148 L106 176 L94 176 L94 148 Q86 126 84 98 Z"
            fill={chest}
          />

          {/* front legs */}
          <g transform="translate(77 118)">
            <path d={LEG} fill={color} stroke="none" />
            <path d={LEG} fill="none" stroke={outline} strokeWidth="3" />
            <path d="M2 22 L9 24" {...stripeLine} />
            <path d="M2 34 L9 36" {...stripeLine} />
          </g>
          <g transform="translate(108 118)">
            <path d={LEG} fill={color} stroke="none" />
            <path d={LEG} fill="none" stroke={outline} strokeWidth="3" />
            <path d="M13 22 L6 24" {...stripeLine} />
            <path d="M13 34 L6 36" {...stripeLine} />
          </g>

          {/* front paws */}
          <ellipse cx="85" cy="177" rx="12" ry="7.5" {...paw} />
          <ellipse cx="115" cy="177" rx="12" ry="7.5" {...paw} />
          <path
            d="M81 174 L81 180 M89 174 L89 180 M111 174 L111 180 M119 174 L119 180"
            fill="none"
            stroke={outline}
            strokeWidth="1.6"
          />
        </g>

        {/* head (tilts a little when sleeping) */}
        <g
          strokeLinejoin="round"
          strokeLinecap="round"
          transform={mood === 'sleeping' ? 'rotate(-4 100 104)' : undefined}
        >
          <path d={HEAD} {...body} />
          <path d={MUZZLE} fill={chest} />

          <path d="M100 25 L100 42" {...stripeLine} />
          <path d="M88 27 L91 42" {...stripeLine} />
          <path d="M112 27 L109 42" {...stripeLine} />
          <path d="M46 62 L64 68" {...stripeLine} />
          <path d="M45 75 L62 77" {...stripeLine} />
          <path d="M154 62 L136 68" {...stripeLine} />
          <path d="M155 75 L138 77" {...stripeLine} />

          {/* ears */}
          <path d={`${LEFT_EAR} Z`} fill={color} />
          <path d={LEFT_EAR} fill="none" stroke={outline} strokeWidth="3" />
          <path d={`${RIGHT_EAR} Z`} fill={color} />
          <path d={RIGHT_EAR} fill="none" stroke={outline} strokeWidth="3" />
          <path d="M51 44 Q50 26 54 17 Q64 20 72 27 Z" fill={innerEar} />
          <path d="M149 44 Q150 26 146 17 Q136 20 128 27 Z" fill={innerEar} />

          {/* face */}
          <Eyes mood={mood} ink={ink} dark={dark} />
          <path
            d="M94 72.5 Q100 70 106 72.5 Q103 79 100 80 Q97 79 94 72.5 Z"
            fill="#e07a8f"
            stroke={outline}
            strokeWidth="1.5"
          />
          <Mouth mood={mood} outline={outline} />

          <Accessory type={accessory} ink={ink} outline={outline} />
        </g>
      </svg>
    </div>
  )
}

export default Cat