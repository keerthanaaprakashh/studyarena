import { useEffect } from 'react'
import { applyPalette } from '../lib/palette'

export const CAT_COLORS = [
  { name: 'Ginger', value: '#f4a259' },
  { name: 'Grey', value: '#b8c0cc' },
  { name: 'Cream', value: '#f3e2c7' },
  { name: 'Midnight', value: '#4a4a55' },
]

export const ACCESSORIES = ['None', 'Bow', 'Party hat', 'Glasses']

const OUTLINE = '#2f2f3a'

function Face({ mood, ink }) {
  const line = { stroke: ink, strokeWidth: 3, fill: 'none', strokeLinecap: 'round' }

  return (
    <g>
      {mood === 'sleeping' && (
        <>
          <path d="M79 84 Q88 92 97 84" {...line} />
          <path d="M103 84 Q112 92 121 84" {...line} />
        </>
      )}

      {mood === 'idle' && (
        <>
          <circle cx="88" cy="85" r="5" fill={ink} />
          <circle cx="112" cy="85" r="5" fill={ink} />
          <circle cx="90" cy="83" r="1.6" fill="#ffffff" />
          <circle cx="114" cy="83" r="1.6" fill="#ffffff" />
        </>
      )}

      {mood === 'cranky' && (
        <>
          <circle cx="88" cy="87" r="4.5" fill={ink} />
          <circle cx="112" cy="87" r="4.5" fill={ink} />
          <path d="M76 72 L97 80" {...line} />
          <path d="M124 72 L103 80" {...line} />
        </>
      )}

      {mood === 'happy' && (
        <>
          <path d="M79 87 Q88 77 97 87" {...line} />
          <path d="M103 87 Q112 77 121 87" {...line} />
          <circle cx="75" cy="96" r="6" fill="#f6b8c4" opacity="0.7" />
          <circle cx="125" cy="96" r="6" fill="#f6b8c4" opacity="0.7" />
        </>
      )}

      <ellipse cx="100" cy="93" rx="4" ry="3" fill="#f08aa0" />

      {mood === 'cranky' ? (
        <>
          <ellipse cx="100" cy="104" rx="8" ry="7" fill="#7a2230" />
          <ellipse cx="100" cy="107" rx="4" ry="2.5" fill="#f08aa0" />
        </>
      ) : mood === 'happy' ? (
        <path d="M91 98 Q100 109 109 98" {...line} />
      ) : (
        <path d="M94 99 Q100 103 106 99" {...line} />
      )}

      <g stroke={ink} strokeWidth="1.5" opacity="0.6" strokeLinecap="round">
        <path d="M64 92 L40 88" />
        <path d="M64 97 L40 99" />
        <path d="M136 92 L160 88" />
        <path d="M136 97 L160 99" />
      </g>
    </g>
  )
}

function Accessory({ type, ink }) {
  if (type === 'Bow') {
    return (
      <g stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round">
        <polygon points="100,46 80,35 80,57" fill="#e86a92" />
        <polygon points="100,46 120,35 120,57" fill="#e86a92" />
        <circle cx="100" cy="46" r="6" fill="#c94d78" />
      </g>
    )
  }

  if (type === 'Party hat') {
    return (
      <g stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round">
        <polygon points="82,50 100,8 118,50" fill="#6aa9f0" />
        <circle cx="100" cy="8" r="6" fill="#ffffff" />
      </g>
    )
  }

  if (type === 'Glasses') {
    return (
      <g stroke={ink} strokeWidth="3" fill="rgba(255,255,255,0.25)" strokeLinecap="round">
        <circle cx="88" cy="86" r="12" />
        <circle cx="112" cy="86" r="12" />
        <path d="M76 85 L66 81" fill="none" />
        <path d="M124 85 L134 81" fill="none" />
      </g>
    )
  }

  return null
}

function Cat({ mood, color, accessory, name, bubble }) {
  useEffect(() => {
    applyPalette(color)
  }, [color])

  const ink = color === '#4a4a55' ? '#f1f1f6' : OUTLINE
  const animation =
    mood === 'cranky'
      ? 'animate-shake'
      : mood === 'sleeping'
        ? 'animate-breathe'
        : mood === 'happy'
          ? 'animate-hop'
          : ''

  return (
    <div className="relative mx-auto w-56 pt-6">
      {bubble && (
        <p className="absolute top-0 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-slate-800 border border-slate-700 rounded-full px-4 py-1 text-sm font-bold">
          {bubble}
        </p>
      )}

      {mood === 'sleeping' &&
        ['z', 'Z', 'z'].map((letter, index) => (
          <span
            key={index}
            className="absolute right-4 top-10 font-bold text-slate-400 animate-float-z"
            style={{ animationDelay: `${index * 0.9}s` }}
          >
            {letter}
          </span>
        ))}

      <svg
        viewBox="0 0 200 160"
        role="img"
        aria-label={`${name} the cat is ${mood}`}
        className={`w-full origin-bottom ${animation}`}
      >
        <g strokeLinejoin="round" strokeLinecap="round">
          <path
            d="M160 125 Q198 118 186 80"
            fill="none"
            stroke={OUTLINE}
            strokeWidth="18"
          />
          <path
            d="M160 125 Q198 118 186 80"
            fill="none"
            stroke={color}
            strokeWidth="12"
          />

          <ellipse
            cx="100"
            cy="118"
            rx="70"
            ry="36"
            fill={color}
            stroke={OUTLINE}
            strokeWidth="3"
          />
          <ellipse cx="78" cy="143" rx="15" ry="9" fill={color} stroke={OUTLINE} strokeWidth="3" />
          <ellipse cx="122" cy="143" rx="15" ry="9" fill={color} stroke={OUTLINE} strokeWidth="3" />

          <polygon points="66,62 70,26 96,48" fill={color} stroke={OUTLINE} strokeWidth="3" />
          <polygon points="134,62 130,26 104,48" fill={color} stroke={OUTLINE} strokeWidth="3" />
          <polygon points="72,52 74,36 86,46" fill="#f6b8c4" />
          <polygon points="128,52 126,36 114,46" fill="#f6b8c4" />

          <circle cx="100" cy="84" r="40" fill={color} stroke={OUTLINE} strokeWidth="3" />
        </g>

        <Face mood={mood} ink={ink} />
        <Accessory type={accessory} ink={ink} />
      </svg>
    </div>
  )
}

export default Cat