import { BADGES } from '../lib/badges'
import { ACCESSORY_LEVELS, COLOR_LEVELS } from '../lib/unlocks'
import { ACCESSORIES, CAT_COLORS } from './Cat'

const TIERS = { bronze: '#c98a52', silver: '#aeb8c6', gold: '#f2b93b' }

function Medal({ tier, locked }) {
  const paw = locked ? 'var(--color-slate-400)' : '#ffffff'

  return (
    <svg viewBox="0 0 48 48" className="w-14 h-14" aria-hidden="true">
      <circle
        cx="24"
        cy="24"
        r="21"
        fill={locked ? 'var(--color-slate-700)' : TIERS[tier]}
        stroke="rgba(0,0,0,0.25)"
        strokeWidth="2"
      />
      <circle
        cx="24"
        cy="24"
        r="16.5"
        fill="none"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="1.5"
        strokeDasharray="2 3"
      />
      <g fill={paw}>
        <ellipse cx="24" cy="29.5" rx="6.5" ry="5" />
        <ellipse cx="15.5" cy="23" rx="2.6" ry="3.4" transform="rotate(-20 15.5 23)" />
        <ellipse cx="20.5" cy="17.5" rx="2.6" ry="3.6" />
        <ellipse cx="27.5" cy="17.5" rx="2.6" ry="3.6" />
        <ellipse cx="32.5" cy="23" rx="2.6" ry="3.4" transform="rotate(20 32.5 23)" />
      </g>
    </svg>
  )
}

function Badges({ stats }) {
  const earnedCount = BADGES.filter((badge) => badge.earned(stats)).length
  const intoLevel = stats.xp % 100

  return (
    <div className="mt-6 space-y-8">
      <section>
        <h2 className="font-bold text-lg">Level {stats.level}</h2>
        <p className="text-sm text-slate-400">
          {stats.xp} XP · {100 - intoLevel} XP to level {stats.level + 1}
        </p>
        <div className="h-3 mt-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-violet-600 transition-all"
            style={{ width: `${intoLevel}%` }}
          />
        </div>
      </section>

      <section>
        <h2 className="font-bold text-lg mb-3">
          Badges · {earnedCount}/{BADGES.length}
        </h2>
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {BADGES.map((badge) => {
            const earned = badge.earned(stats)

            return (
              <li
                key={badge.id}
                className={`flex flex-col items-center text-center rounded-xl p-3 bg-slate-800 ${
                  earned ? '' : 'opacity-60'
                }`}
              >
                <Medal tier={badge.tier} locked={!earned} />
                <p className="mt-2 text-sm font-bold">{badge.name}</p>
                <p className="text-xs text-slate-400">{badge.desc}</p>
              </li>
            )
          })}
        </ul>
      </section>

      <section>
        <h2 className="font-bold text-lg mb-3">Cat unlocks</h2>

        <p className="text-sm text-slate-400 mb-2">Fur colours</p>
        <div className="flex flex-wrap gap-5">
          {CAT_COLORS.map((color) => {
            const need = COLOR_LEVELS[color.value]
            const open = stats.level >= need

            return (
              <div key={color.value} className="text-center text-xs">
                <span
                  style={{ background: color.value }}
                  className={`block w-10 h-10 mx-auto rounded-full border-2 border-slate-700 ${
                    open ? '' : 'opacity-30'
                  }`}
                />
                <p className="mt-1 font-bold">{color.name}</p>
                <p className="text-slate-400">{open ? 'Unlocked' : `Level ${need}`}</p>
              </div>
            )
          })}
        </div>

        <p className="text-sm text-slate-400 mt-5 mb-2">Accessories</p>
        <div className="flex flex-wrap gap-2">
          {ACCESSORIES.map((accessory) => {
            const need = ACCESSORY_LEVELS[accessory]
            const open = stats.level >= need

            return (
              <span
                key={accessory}
                className={`px-4 py-1 rounded-full text-sm ${
                  open ? 'bg-violet-600' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {accessory}
                {!open && ` · Lv ${need}`}
              </span>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default Badges