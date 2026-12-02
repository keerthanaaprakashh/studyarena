import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { calculateStats } from '../lib/stats'
import WeekChart from './WeekChart'

const DEFAULTS = { focus: 25, break: 5 }
const LIMITS = { focus: 180, break: 60 }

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

function Timer() {
  const [durations, setDurations] = useState(getSavedDurations)
  const [draft, setDraft] = useState(durations)
  const [mode, setMode] = useState('focus')
  const [secondsLeft, setSecondsLeft] = useState(() => durations.focus * 60)
  const [endTime, setEndTime] = useState(null)
  const [stats, setStats] = useState(() => calculateStats([]))
  const [message, setMessage] = useState('')

  const isRunning = endTime !== null

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch((error) => setMessage(error.message))
  }, [])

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

  function toggleTimer() {
    if (isRunning) {
      setSecondsLeft(Math.max(0, Math.ceil((endTime - Date.now()) / 1000)))
      setEndTime(null)
    } else {
      setMessage('')
      setEndTime(Date.now() + secondsLeft * 1000)
    }
  }

  function changeMode(newMode) {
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

  const cards = [
    { label: 'Day streak', value: stats.streak },
    { label: 'XP', value: stats.xp },
    { label: 'Level', value: stats.level },
    { label: 'Sessions', value: stats.sessions },
    { label: 'Minutes', value: stats.minutes },
    { label: 'Today (min)', value: stats.week.at(-1).minutes },
  ]

  return (
    <div className="text-center">
      <div className="flex justify-center gap-2 mt-8">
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

      <div className="text-7xl font-mono font-bold my-10">
        {minutes}:{seconds}
      </div>

      <div className="flex justify-center gap-3">
        <button
          onClick={toggleTimer}
          className="px-8 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 font-semibold cursor-pointer"
        >
          {isRunning ? 'Pause' : 'Start'}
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