import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { calculateStats } from '../lib/stats'
import { playMeow } from '../lib/meow'
import {
  setAmbientVolume,
  startAmbient,
  stopAmbient,
  unlockAmbient,
} from '../lib/ambient'
import { DEFAULT_CAT } from '../lib/prefs'
import { BADGES } from '../lib/badges'
import { unlocksAtLevel } from '../lib/unlocks'
import { useExtension } from '../lib/extension'
import WeekChart from './WeekChart'
import Cat from './Cat'

const DEFAULTS = { focus: 25, break: 5 }
const LIMITS = { focus: 180, break: 60 }
const DEFAULT_GOAL = 60

const SOUNDS = [
  { id: 'off', label: 'Off' },
  { id: 'rain', label: 'Rain' },
  { id: 'waves', label: 'Waves' },
  { id: 'brown', label: 'Brown noise' },
]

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

function clampGoal(value) {
  return Math.min(600, Math.max(10, Math.round(Number(value)) || DEFAULT_GOAL))
}

function getSavedDurations() {
  const saved = JSON.parse(localStorage.getItem('durations') || 'null')
  if (!saved) return DEFAULTS

  return {
    focus: clamp(saved.focus, LIMITS.focus),
    break: clamp(saved.break, LIMITS.break),
  }
}

function getSavedGoal() {
  const saved = Number(localStorage.getItem('dailyGoal'))
  return saved >= 10 ? clampGoal(saved) : DEFAULT_GOAL
}

function getSavedSound() {
  const saved = localStorage.getItem('ambientSound')
  return SOUNDS.some((sound) => sound.id === saved) ? saved : 'off'
}

function getSavedVolume() {
  const raw = localStorage.getItem('ambientVolume')
  const saved = raw === null ? 0.5 : Number(raw)
  return Number.isFinite(saved) ? Math.min(1, Math.max(0, saved)) : 0.5
}

async function fetchStats() {
  const { data, error } = await supabase
    .from('study_sessions')
    .select('minutes, completed_at, subject')
    .order('completed_at', { ascending: false })

  if (error) throw error

  return calculateStats(data)
}

async function addSession(minutes, subject) {
  const { error } = await supabase
    .from('study_sessions')
    .insert({ minutes, subject })

  if (error) throw error

  return fetchStats()
}

function Timer({
  activeTab = 'Focus',
  cat,
  rules,
  sites,
  muted,
  onFocusChange,
  onStatsChange,
}) {
  const [durations, setDurations] = useState(getSavedDurations)
  const [goal, setGoal] = useState(getSavedGoal)
  const [draft, setDraft] = useState(() => ({ ...durations, goal }))
  const [subject, setSubject] = useState(
    () => localStorage.getItem('subject') || '',
  )
  const [sound, setSound] = useState(getSavedSound)
  const [volume, setVolume] = useState(getSavedVolume)
  const [mode, setMode] = useState('focus')
  const [secondsLeft, setSecondsLeft] = useState(() => durations.focus * 60)
  const [endTime, setEndTime] = useState(null)
  const [stats, setStats] = useState(() => calculateStats([]))
  const [message, setMessage] = useState('')
  const [flash, setFlash] = useState(null)
  const [away, setAway] = useState(false)
  const live = useRef({ goal, today: 0, level: 1, badges: [] })

  const isRunning = endTime !== null
  const isFocusing = isRunning && mode === 'focus'
  const catName = cat.name.trim() || DEFAULT_CAT.name

  // Tab guard: the Chrome extension tells us which site is open
  const extension = useExtension({
    focusing: isFocusing,
    sites,
    onWake: (reason, host) =>
      wakeCat(
        reason === 'blocked'
          ? ` because you opened ${host}`
          : ` because ${host} is not a study site`,
      ),
    onAway: setAway,
  })

  useEffect(() => {
    live.current = {
      goal,
      today: stats.today,
      level: stats.level,
      badges: BADGES.filter((badge) => badge.earned(stats)).map(
        (badge) => badge.id,
      ),
    }
    if (onStatsChange) onStatsChange(stats)
  }, [goal, stats, onStatsChange])

  useEffect(() => {
    if (onFocusChange) onFocusChange(isFocusing)
  }, [isFocusing, onFocusChange])

  // Focus sounds play only while the cat is asleep
  useEffect(() => {
    if (isFocusing && sound !== 'off') {
      startAmbient(sound, volume)
    } else {
      stopAmbient()
    }

    return () => stopAmbient()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocusing, sound])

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
        const before = live.current

        setMessage('Saving...')
        setFlash({ mood: 'happy', text: 'Purrrr. Good job!' })
        addSession(durations.focus, subject.trim() || 'General')
          .then((newStats) => {
            setStats(newStats)

            const reachedGoal =
              before.today < before.goal && newStats.today >= before.goal
            const leveledUp = newStats.level > before.level

            const unlocked = []
            for (let level = before.level + 1; level <= newStats.level; level++) {
              unlocked.push(...unlocksAtLevel(level))
            }

            const newBadges = BADGES.filter(
              (badge) =>
                badge.earned(newStats) && !before.badges.includes(badge.id),
            ).map((badge) => badge.name)

            const notes = []
            if (reachedGoal) notes.push('Daily goal reached!')
            if (leveledUp) notes.push(`Level ${newStats.level}!`)
            if (unlocked.length) notes.push(`Unlocked: ${unlocked.join(', ')}.`)
            if (newBadges.length) notes.push(`New badge: ${newBadges.join(', ')}.`)
            setMessage(['Session saved.', ...notes].join(' '))

            if (leveledUp) {
              setFlash({ mood: 'happy', text: `Level ${newStats.level}!` })
            } else if (reachedGoal) {
              setFlash({ mood: 'happy', text: 'Daily goal reached!' })
            } else if (newBadges.length) {
              setFlash({ mood: 'happy', text: 'New badge!' })
            }
          })
          .catch((error) => setMessage(`Error: ${error.message}`))
      }

      const nextMode = mode === 'focus' ? 'break' : 'focus'
      setEndTime(null)
      setMode(nextMode)
      setSecondsLeft(durations[nextMode] * 60)
    }, 250)

    return () => clearInterval(id)
  }, [endTime, mode, durations, subject])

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
    if (
      activeTab === 'Focus' ||
      activeTab === 'Badges' ||
      rules.allowedTabs.includes(activeTab)
    ) {
      return
    }

    wakeCat(` because you opened ${activeTab}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab])

  // Without the extension: wake the cat if you leave this page for longer than the grace period
  useEffect(() => {
    if (!isFocusing || !rules.leaveEnabled || extension.connected) return

    let timer = null

    function check() {
      const gone = document.hidden || !document.hasFocus()

      if (gone && timer === null) {
        timer = setTimeout(() => {
          timer = null
          wakeCat(' because you left the page')
        }, rules.grace * 1000)
      } else if (!gone && timer !== null) {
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
  }, [isFocusing, rules.leaveEnabled, rules.grace, extension.connected])

  // With the extension: only leaving Chrome completely counts (other tabs are judged by site)
  useEffect(() => {
    if (!isFocusing || !rules.leaveEnabled || !extension.connected || !away) return

    const id = setTimeout(
      () => wakeCat(' because you left the browser'),
      rules.grace * 1000,
    )
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocusing, rules.leaveEnabled, rules.grace, extension.connected, away])

  function toggleTimer() {
    if (isRunning) {
      if (mode === 'focus') {
        wakeCat(' because you gave up')
        return
      }
      setSecondsLeft(Math.max(0, Math.ceil((endTime - Date.now()) / 1000)))
      setEndTime(null)
    } else {
      unlockAmbient()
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

  function changeSubject(value) {
    setSubject(value)
    localStorage.setItem('subject', value)
  }

  function changeSound(value) {
    setSound(value)
    localStorage.setItem('ambientSound', value)
  }

  function changeVolume(value) {
    const next = Number(value)
    setVolume(next)
    localStorage.setItem('ambientVolume', String(next))
    setAmbientVolume(next)
  }

  function applyDurations(event) {
    event.preventDefault()
    const next = {
      focus: clamp(draft.focus, LIMITS.focus),
      break: clamp(draft.break, LIMITS.break),
    }
    const nextGoal = clampGoal(draft.goal)

    localStorage.setItem('durations', JSON.stringify(next))
    localStorage.setItem('dailyGoal', String(nextGoal))
    setDurations(next)
    setGoal(nextGoal)
    setDraft({ ...next, goal: nextGoal })
    setEndTime(null)
    setSecondsLeft(next[mode] * 60)
    setMessage('Timer updated.')
  }

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const seconds = String(secondsLeft % 60).padStart(2, '0')

  const baseMood = isFocusing ? 'sleeping' : 'idle'
  const mood = flash ? flash.mood : baseMood

  const goalReached = stats.today >= goal
  const goalPercent = Math.min(100, Math.round((stats.today / goal) * 100))

  let status = ''
  if (!flash) {
    if (isFocusing) {
      status = `${catName} is fast asleep. Don't wake ${catName}.`
    } else if (isRunning) {
      status = 'Break time. Stretch your legs.'
    } else if (mode === 'focus') {
      status = goalReached
        ? `${catName} is proud of you. Daily goal done!`
        : `Press Start to let ${catName} nap while you focus.`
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
    { label: 'Today (min)', value: stats.today },
  ]

  const startLabel = isRunning ? (mode === 'focus' ? 'Give up' : 'Pause') : 'Start'
  const topSubject = stats.subjects[0]?.minutes || 1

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
        {extension.connected && (
          <p className="text-xs text-slate-400">Tab guard is on.</p>
        )}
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

      <div className="mt-5">
        <input
          list="subject-list"
          placeholder="What are you studying?"
          value={subject}
          onChange={(e) => changeSubject(e.target.value)}
          maxLength={30}
          disabled={isRunning}
          className="block w-full max-w-xs mx-auto px-4 py-2 rounded-xl bg-slate-800 text-center outline-none focus:ring-2 focus:ring-violet-500 disabled:opacity-50"
        />
        <datalist id="subject-list">
          {stats.subjects.map((item) => (
            <option key={item.subject} value={item.subject} />
          ))}
        </datalist>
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

      <div className="flex flex-wrap items-center justify-center gap-4 mt-5 text-sm text-slate-400">
        <label className="flex items-center gap-2">
          Focus sound
          <select
            value={sound}
            onChange={(e) => changeSound(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-800 text-white outline-none focus:ring-2 focus:ring-violet-500"
          >
            {SOUNDS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        {sound !== 'off' && (
          <label className="flex items-center gap-2">
            Volume
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => changeVolume(e.target.value)}
              className="w-28 accent-violet-600"
            />
          </label>
        )}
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
        <label className="text-xs text-slate-400">
          Daily goal (min)
          <input
            type="number"
            min="10"
            max="600"
            value={draft.goal}
            onChange={(e) => setDraft({ ...draft, goal: e.target.value })}
            disabled={isRunning}
            required
            className="block w-28 mt-1 px-3 py-2 rounded-lg bg-slate-800 text-white text-base disabled:opacity-50"
          />
        </label>
        <button
          type="submit"
          disabled={isRunning}
          className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer disabled:opacity-50"
        >
          Set
        </button>
      </form>

      {message && <p className="mt-4 text-amber-400">{message}</p>}

      <div className="mt-8 text-left">
        <div className="flex justify-between text-sm">
          <span className="font-semibold">Daily goal</span>
          <span className="text-slate-400">
            {stats.today} / {goal} min{goalReached ? ' \u2713' : ''}
          </span>
        </div>
        <div className="h-3 mt-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-violet-600 transition-all"
            style={{ width: `${goalPercent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-6">
        {cards.map((card) => (
          <div key={card.label} className="bg-slate-800 rounded-xl py-3">
            <p className="text-xl font-bold">{card.value}</p>
            <p className="text-xs text-slate-400">{card.label}</p>
          </div>
        ))}
      </div>

      <WeekChart data={stats.week} />

      {stats.subjects.length > 0 && (
        <div className="mt-8 text-left">
          <h2 className="font-semibold mb-3">Time by subject</h2>
          <ul className="space-y-3">
            {stats.subjects.slice(0, 5).map((item) => (
              <li key={item.subject}>
                <div className="flex justify-between text-sm">
                  <span>{item.subject}</span>
                  <span className="text-slate-400">{item.minutes} min</span>
                </div>
                <div className="h-2 mt-1 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-violet-600"
                    style={{
                      width: `${Math.round((item.minutes / topSubject) * 100)}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default Timer