import { useEffect, useState } from 'react'
import Cat from './Cat'

function getLines(stats, focusing, name) {
  if (focusing) return ['Zzz... keep going...', 'Shh. Nap in progress.']

  const lines = []
  const hour = new Date().getHours()

  if (stats?.streak >= 7) {
    lines.push(`${stats.streak} days in a row?! I am impressed.`)
  } else if (stats?.streak >= 2) {
    lines.push(`${stats.streak} day streak. Don't you dare break it.`)
  } else {
    lines.push('One session today starts a streak.')
  }

  if (stats?.today > 0) {
    lines.push(`${stats.today} minutes today. I saw that.`)
  } else {
    lines.push("I'm sleepy. Study so I can nap.")
  }

  if (stats) {
    lines.push(
      `${100 - (stats.xp % 100)} XP until level ${stats.level + 1}. So close-ish.`,
    )
  }
  if (stats?.level >= 5) lines.push('A high-level human. Fancy.')

  if (hour >= 23 || hour < 5) lines.push('It is late. Even cats sleep, you know.')
  else if (hour < 11) lines.push('Good morning. Breakfast first, then books.')
  else lines.push('Drink some water. Then pet me.')

  lines.push(`${name} believes in you. Mostly.`)
  return lines
}

// A note from the cat, shown above the Focus timer
export function CatNote({ stats, focusing, name }) {
  const [index, setIndex] = useState(0)
  const lines = getLines(stats, focusing, name)
  const line = lines[index % lines.length]

  return (
    <button
      onClick={() => setIndex(index + 1)}
      className="cozy-card w-full mb-4 text-left bg-slate-900 border-2 border-slate-700 rounded-3xl px-5 py-3 cursor-pointer"
    >
      <span className="block text-xs text-slate-400">
        {name} says (tap for more)
      </span>
      <span key={line} className="pop-in block font-bold">
        {line}
      </span>
    </button>
  )
}

// A small cat that sits in the corner of the other tabs
function CatCorner({ stats, focusing, cat, name }) {
  const [index, setIndex] = useState(0)
  const [talking, setTalking] = useState(true)
  const lines = getLines(stats, focusing, name)

  useEffect(() => {
    if (!talking) return

    const id = setTimeout(() => setTalking(false), 5000)
    return () => clearTimeout(id)
  }, [talking, index])

  function poke() {
    if (talking) setIndex(index + 1)
    setTalking(true)
  }

  const mood = focusing ? 'sleeping' : talking ? 'happy' : 'idle'

  return (
    <div className="fixed right-2 bottom-2 z-20 flex flex-col items-end">
      {talking && (
        <p className="pop-in max-w-52 mb-1 bg-slate-900 border-2 border-slate-700 rounded-2xl px-3 py-2 text-sm font-bold">
          {lines[index % lines.length]}
        </p>
      )}
      <button
        onClick={poke}
        aria-label={`Talk to ${name}`}
        className="block w-24 h-28 cursor-pointer"
      >
        <div className="w-48 origin-top-left scale-50">
          <Cat
            mood={mood}
            color={cat.color}
            accessory={cat.accessory}
            name={name}
          />
        </div>
      </button>
    </div>
  )
}

export default CatCorner