import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { calculateStats } from '../lib/stats'
import { playMeow } from '../lib/meow'
import { DEFAULT_CAT } from '../lib/prefs'
import WeekChart from './WeekChart'
import Cat from './Cat'

const DEFAULTS = { focus: 25, break: 5 }
const LIMITS = { focus: 180, break: 60 }

const CRANKY_LINES = [
  'MROWW!!',
  'I was SLEEPING.',
  'How dare you.',
  'Hmph. Rude.',
  'Meow. (Angry.)',
]

function clamp(value, max) {
  return Math.min(max, Math.max(1, Math.round(Number(value)) || 1))
}

function getSavedDurations() {
  const saved = JSON.parse(localStorage.getItem('durations') || 'null')
  if (!saved) return DEFAULTS

  return {
    focus: clamp(saved.focus, LIMITS.focus),
    break: clamp(saved.break, LIMITS.break),
  }
}

async function fetchStats() {
  const { data, error } = await supabase
    .from('study_sessions')
    .select('minutes, completed_at')
    .order('completed_at', { ascending: false })

  if (error) throw error

  return calculateStats(data)
}

async function addSession(minutes) {
  const { error } = await supabase.from('study_sessions').insert({ minutes })

  if (error) throw error

  return fetchStats()
}

function Timer({ activeTab = 'Focus', cat, rules, muted, onFocusChange }) {
  const [durations, setDurations] = useState(getSavedDurations)
  const [draft, setDraft] = useState(durations)
  const [mode, setMode] = useState('focus')
  const [secondsLeft, setSecondsLeft] = useState(() => durations.focus * 60)
  const [endTime, setEndTime] = useState(null)
  const [stats, setStats] = useState(() => calculateStats([]))
  const [message, setMessage] = useState('')
  const [flash, setFlash] = useState(null)

  const isRunning = endTime !== null
  const isFocusing = isRunning && mode === 'focus'
  const catName = cat.name.trim() || DEFAULT_CAT.name

  useEffect(() => {
    if (onFocusChange) onFocusChange(isFocusing)
  }, [isFocusing, onFocusChange])

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch((error) => setMessage(error.message))
  }, [])

  useEffect(() => {
    if (!flash) return

    const id = setTimeout(() => setFlash(null), 4500)
    return () => clearTimeout(id)
  }, [flash])

  useEffect(() => {
    if (endTime === null) return

    const id = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))

      if (remaining > 0) {
        setSecondsLeft(remaining)
        return
      }

      clearInterval(id)

      if (mode === 'focus') {
        setMessage('Saving...')
        setFlash({ mood: 'happy', text: 'Purrrr. Good job!' })
        addSession(durations.focus)
          .then((newStats) => {
            setStats(newStats)
            setMessage('Session saved.')
          })
          .catch((error) => setMessage(`Error: ${error.message}`))
      }

      const nextMode = mode === 'focus' ? 'break' : 'focus'
      setEndTime(null)
      setMode(nextMode)
      setSecondsLeft(durations[nextMode] * 60)
    }, 250)

    return () => clearInterval(id)
  }, [endTime, mode, durations])

  function wakeCat(reason) {
    const line = CRANKY_LINES[Math.floor(Math.random() * CRANKY_LINES.length)]
    setEndTime(null)
    setSecondsLeft(durations.focus * 60)
    setFlash({ mood: 'cranky', text: line })
    setMessage(`${catName} woke up cranky${reason}. No session saved.`)
    if (!muted) playMeow()
  }

  // Wake the cat if you open an in-app tab that is not allowed
  useEffect(() => {
    if (!isFocusing) return
    if (activeTab === 'Focus' || rules.allowedTabs.includes(activeTab)) return

    wakeCat(` because you opened ${activeTab}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab])

  // Wake the cat if you leave this page for longer than the grace period
  useEffect(() => {
    if (!isFocusing || !rules.leaveEnabled) return

    let timer = null

    function check() {
      const away = document.hidden || !document.hasFocus()

      if (away && timer === null) {
        timer = setTimeout(() => {
          timer = null
          wakeCat(' because you left the page')
        }, rules.grace * 1000)
      } else if (!away && timer !== null) {
        clearTimeout(timer)
        timer = null
      }
    }

    document.addEventListener('visibilitychange', check)
    window.addEventListener('blur', check)
    window.addEventListener('focus', check)

    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('blur', check)
      window.removeEventListener('focus', check)
      if (timer !== null) clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocusing, rules.leaveEnabled, rules.grace])

  function toggleTimer() {
    if (isRunning) {
      if (mode === 'focus') {
        wakeCat(' because you gave up')
        return
      }
      setSecondsLeft(Math.max(0, Math.ceil((endTime - Date.now()) / 1000)))
      setEndTime(null)
    } else {
      setMessage('')
      setFlash(null)
      setEndTime(Date.now() + secondsLeft * 1000)
    }
  }

  function changeMode(newMode) {
    if (isFocusing) wakeCat(' because you gave up')

    setEndTime(null)
    setMode(newMode)
    setSecondsLeft(durations[newMode] * 60)
  }

  function applyDurations(event) {
    event.preventDefault()
    const next = {
      focus: clamp(draft.focus, LIMITS.focus),
      break: clamp(draft.break, LIMITS.break),
    }
    localStorage.setItem('durations', JSON.stringify(next))
    setDurations(next)
    setDraft(next)
    setEndTime(null)
    setSecondsLeft(next[mode] * 60)
    setMessage('Timer updated.')
  }

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const seconds = String(secondsLeft % 60).padStart(2, '0')

  const baseMood = isFocusing ? 'sleeping' : 'idle'
  const mood = flash ? flash.mood : baseMood

  let status = ''
  if (!flash) {
    if (isFocusing) {
      status = `${catName} is fast asleep. Don't wake ${catName}.`
    } else if (isRunning) {
      status = 'Break time. Stretch your legs.'
    } else if (mode === 'focus') {
      status = `Press Start to let ${catName} nap while you focus.`
    } else {
      status = 'Take a short break.'
    }
  }

  const cards = [
    { label: 'Day streak', value: stats.streak },
    { label: 'XP', value: stats.xp },
    { label: 'Level', value: stats.level },
    { label: 'Sessions', value: stats.sessions },
    { label: 'Minutes', value: stats.minutes },
    { label: 'Today (min)', value: stats.week.at(-1).minutes },
  ]

  const startLabel = isRunning ? (mode === 'focus' ? 'Give up' : 'Pause') : 'Start'

  return (
    <div className="text-center">
      <div className="mt-6">
        <Cat
          mood={mood}
          color={cat.color}
          accessory={cat.accessory}
          name={catName}
          bubble={flash?.text}
        />
        <p className="text-sm text-slate-400 min-h-5">{status}</p>
      </div>

      <div className="flex justify-center gap-2 mt-6">
        {Object.keys(DEFAULTS).map((name) => (
          <button
            key={name}
            onClick={() => changeMode(name)}
            className={`px-5 py-2 rounded-full capitalize cursor-pointer ${
              mode === name ? 'bg-violet-600' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="text-7xl font-mono font-bold my-8">
        {minutes}:{seconds}
      </div>

      <div className="flex justify-center gap-3">
        <button
          onClick={toggleTimer}
          className="px-8 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 font-semibold cursor-pointer"
        >
          {startLabel}
        </button>
        <button
          onClick={() => changeMode(mode)}
          className="px-8 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold cursor-pointer"
        >
          Reset
        </button>
      </div>

      <form
        onSubmit={applyDurations}
        className="flex flex-wrap justify-center items-end gap-3 mt-6"
      >
        {Object.keys(DEFAULTS).map((name) => (
          <label key={name} className="text-xs text-slate-400 capitalize">
            {name} (min)
            <input
              type="number"
              min="1"
              max={LIMITS[name]}
              value={draft[name]}
              onChange={(e) => setDraft({ ...draft, [name]: e.target.value })}
              disabled={isRunning}
              required
              className="block w-24 mt-1 px-3 py-2 rounded-lg bg-slate-800 text-white text-base disabled:opacity-50"
            />
          </label>
        ))}
        <button
          type="submit"
          disabled={isRunning}
          className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer disabled:opacity-50"
        >
          Set
        </button>
      </form>

      {message && <p className="mt-4 text-amber-400">{message}</p>}

      <div className="grid grid-cols-3 gap-2 mt-8">
        {cards.map((card) => (
          <div key={card.label} className="bg-slate-800 rounded-xl py-3">
            <p className="text-xl font-bold">{card.value}</p>
            <p className="text-xs text-slate-400">{card.label}</p>
          </div>
        ))}
      </div>

      <WeekChart data={stats.week} />
    </div>
  )
}

export default Timer