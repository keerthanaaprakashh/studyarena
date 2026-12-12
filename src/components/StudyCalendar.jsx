import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const INPUT =
  'min-w-0 px-3 py-2 rounded-lg bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500'
const BUTTON =
  'px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 cursor-pointer'

export function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function daysUntil(value) {
  const today = new Date(`${dateKey(new Date())}T00:00:00`)
  const days = Math.round((new Date(`${value}T00:00:00`) - today) / 86400000)

  if (days === 0) return 'today'
  return days === 1 ? 'tomorrow' : `in ${days} days`
}

function shade(minutes, goal) {
  if (!minutes) return 'bg-slate-800'
  if (minutes >= goal) return 'bg-violet-600'
  if (minutes >= goal / 2) return 'bg-violet-600/60'
  return 'bg-violet-600/30'
}

function StudyCalendar({ daily, goal }) {
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState(() => dateKey(new Date()))
  const [todos, setTodos] = useState([])
  const [exams, setExams] = useState([])
  const [task, setTask] = useState('')
  const [exam, setExam] = useState({ subject: '', time: '' })
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const reload = () => setRefresh((count) => count + 1)
    window.addEventListener('plans-changed', reload)
    return () => window.removeEventListener('plans-changed', reload)
  }, [])

  useEffect(() => {
    let ignore = false

    Promise.all([
      supabase
        .from('todos')
        .select('id, title, done, due_date')
        .not('due_date', 'is', null)
        .order('created_at', { ascending: true }),
      supabase
        .from('exams')
        .select('id, subject, exam_date, exam_time')
        .order('exam_date', { ascending: true })
        .order('exam_time', { ascending: true }),
    ]).then(([todoResult, examResult]) => {
      if (ignore) return
      const failed = todoResult.error || examResult.error
      if (failed) {
        setError(failed.message)
        return
      }
      setTodos(todoResult.data)
      setExams(examResult.data)
    })

    return () => {
      ignore = true
    }
  }, [refresh])

  async function run(query) {
    setError('')
    const { error } = await query
    if (error) setError(error.message)
    else window.dispatchEvent(new Event('plans-changed'))
    return !error
  }

  async function addTask(event) {
    event.preventDefault()
    const title = task.trim()
    if (!title) return

    const saved = await run(
      supabase.from('todos').insert({ title, due_date: selected }),
    )
    if (saved) setTask('')
  }

  async function addExam(event) {
    event.preventDefault()
    const subject = exam.subject.trim()
    if (!subject) return

    const saved = await run(
      supabase.from('exams').insert({
        subject,
        exam_date: selected,
        exam_time: exam.time || null,
      }),
    )
    if (saved) setExam({ subject: '', time: '' })
  }

  const today = new Date()
  const todayKey = dateKey(today)
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const blanks = (first.getDay() + 6) % 7

  const cells = []
  let monthMinutes = 0
  let studyDays = 0

  for (let i = 0; i < blanks; i++) cells.push(null)

  for (let day = 1; day <= daysInMonth; day++) {
    const key = dateKey(new Date(first.getFullYear(), first.getMonth(), day))
    const minutes = daily[key] || 0

    monthMinutes += minutes
    if (minutes) studyDays += 1

    cells.push({
      day,
      key,
      minutes,
      hasExam: exams.some((item) => item.exam_date === key),
      hasTask: todos.some((item) => item.due_date === key && !item.done),
    })
  }

  const dayExams = exams.filter((item) => item.exam_date === selected)
  const dayTodos = todos.filter((item) => item.due_date === selected)
  const upcoming = exams.filter((item) => item.exam_date >= todayKey).slice(0, 5)

  return (
    <div className="mt-8 text-left">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">Study calendar</h2>
        <div className="flex items-center gap-3 text-sm">
          <button
            onClick={() => setOffset(offset - 1)}
            aria-label="Previous month"
            className="px-2 text-slate-400 hover:text-white cursor-pointer"
          >
            {'\u2039'}
          </button>
          <span className="w-32 text-center">
            {first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </span>
          <button
            onClick={() => setOffset(offset + 1)}
            aria-label="Next month"
            className="px-2 text-slate-400 hover:text-white cursor-pointer"
          >
            {'\u203a'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-slate-400">
        {DAY_LABELS.map((label, index) => (
          <span key={index}>{label}</span>
        ))}

        {cells.map((cell, index) =>
          cell ? (
            <button
              key={cell.key}
              onClick={() => setSelected(cell.key)}
              title={`${cell.minutes} min`}
              className={`aspect-square rounded-md flex flex-col items-center justify-center cursor-pointer ${shade(
                cell.minutes,
                goal,
              )} ${cell.hasExam ? 'border-2 border-red-400' : ''} ${
                selected === cell.key ? 'ring-2 ring-violet-500' : ''
              }`}
            >
              <span
                className={`${
                  cell.hasExam
                    ? 'text-red-400 font-bold'
                    : cell.minutes
                      ? 'text-white'
                      : ''
                } ${cell.key === todayKey ? 'underline font-bold' : ''}`}
              >
                {cell.day}
              </span>
              {cell.hasTask && <i className="w-1.5 h-1.5 rounded-full bg-green-400" />}
            </button>
          ) : (
            <span key={`blank-${index}`} />
          ),
        )}
      </div>

      <div className="flex items-center justify-between mt-3 text-xs text-slate-400">
        <span>
          {studyDays} study {studyDays === 1 ? 'day' : 'days'}, {monthMinutes} min
        </span>
        <span className="flex items-center gap-2">
          <span className="text-red-400 font-bold">Exam</span>
          <i className="w-1.5 h-1.5 rounded-full bg-green-400" /> Task
        </span>
      </div>

      <div className="mt-4 rounded-2xl border-2 border-slate-700 p-3">
        <p className="font-bold">{formatDate(selected)}</p>

        {dayExams.length === 0 && dayTodos.length === 0 && (
          <p className="text-sm text-slate-400">Nothing planned.</p>
        )}

        <ul className="mt-2 space-y-1 text-sm">
          {dayExams.map((item) => (
            <li key={`exam-${item.id}`} className="flex justify-between gap-3">
              <span className="min-w-0 break-words text-red-400 font-bold">
                Exam: {item.subject}
                {item.exam_time && ` at ${item.exam_time.slice(0, 5)}`}
              </span>
              <button
                onClick={() =>
                  run(supabase.from('exams').delete().eq('id', item.id))
                }
                className="text-slate-400 underline cursor-pointer"
              >
                Remove
              </button>
            </li>
          ))}
          {dayTodos.map((item) => (
            <li key={`todo-${item.id}`}>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() =>
                    run(
                      supabase
                        .from('todos')
                        .update({ done: !item.done })
                        .eq('id', item.id),
                    )
                  }
                />
                <span
                  className={`min-w-0 break-words ${
                    item.done ? 'line-through text-slate-400' : ''
                  }`}
                >
                  {item.title}
                </span>
              </label>
            </li>
          ))}
        </ul>

        <form onSubmit={addTask} className="flex gap-2 mt-3 text-sm">
          <input
            placeholder="Schedule a task..."
            value={task}
            onChange={(e) => setTask(e.target.value)}
            maxLength={120}
            required
            className={`${INPUT} flex-1`}
          />
          <button type="submit" className={BUTTON}>
            Add task
          </button>
        </form>

        <form onSubmit={addExam} className="flex flex-wrap gap-2 mt-2 text-sm">
          <input
            placeholder="Exam subject..."
            value={exam.subject}
            onChange={(e) => setExam({ ...exam, subject: e.target.value })}
            maxLength={60}
            required
            className={`${INPUT} flex-1`}
          />
          <input
            type="time"
            value={exam.time}
            onChange={(e) => setExam({ ...exam, time: e.target.value })}
            aria-label="Exam time (optional)"
            className={INPUT}
          />
          <button type="submit" className={BUTTON}>
            Add exam
          </button>
        </form>

        {error && <p className="mt-2 text-sm text-amber-400">{error}</p>}
      </div>

      {upcoming.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold mb-2">Exam timetable</h3>
          <ul className="space-y-1 text-sm">
            {upcoming.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span className="min-w-0 break-words text-red-400 font-bold">
                  {item.subject}
                </span>
                <span className="text-slate-400 text-right">
                  {formatDate(item.exam_date)}
                  {item.exam_time && `, ${item.exam_time.slice(0, 5)}`} (
                  {daysUntil(item.exam_date)})
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default StudyCalendar