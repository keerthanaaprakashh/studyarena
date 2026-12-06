import { useState } from 'react'

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function shade(minutes, goal) {
  if (!minutes) return 'bg-slate-800'
  if (minutes >= goal) return 'bg-violet-600'
  if (minutes >= goal / 2) return 'bg-violet-600/60'
  return 'bg-violet-600/30'
}

function StudyCalendar({ daily, goal }) {
  const [offset, setOffset] = useState(0)

  const today = new Date()
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const blanks = (first.getDay() + 6) % 7

  const cells = []
  let monthMinutes = 0
  let studyDays = 0

  for (let i = 0; i < blanks; i++) cells.push(null)

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(first.getFullYear(), first.getMonth(), day)
    const minutes = daily[dateKey(date)] || 0

    monthMinutes += minutes
    if (minutes) studyDays += 1

    cells.push({
      day,
      minutes,
      isToday: offset === 0 && day === today.getDate(),
      isFuture: date > today,
    })
  }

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
            ‹
          </button>
          <span className="w-32 text-center">
            {first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </span>
          <button
            onClick={() => setOffset(offset + 1)}
            disabled={offset >= 0}
            aria-label="Next month"
            className="px-2 text-slate-400 hover:text-white cursor-pointer disabled:opacity-30"
          >
            ›
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-slate-400">
        {DAY_LABELS.map((label, index) => (
          <span key={index}>{label}</span>
        ))}

        {cells.map((cell, index) =>
          cell ? (
            <div
              key={index}
              title={`${cell.minutes} min`}
              className={`aspect-square rounded-md flex items-center justify-center ${shade(
                cell.minutes,
                goal,
              )} ${cell.isFuture ? 'opacity-40' : ''} ${
                cell.isToday ? 'ring-2 ring-violet-500' : ''
              }`}
            >
              <span className={cell.minutes ? 'text-white' : ''}>{cell.day}</span>
            </div>
          ) : (
            <span key={index} />
          ),
        )}
      </div>

      <div className="flex items-center justify-between mt-3 text-xs text-slate-400">
        <span>
          {studyDays} study {studyDays === 1 ? 'day' : 'days'} · {monthMinutes} min
        </span>
        <span className="flex items-center gap-1">
          Less
          <i className="w-3 h-3 rounded-sm bg-slate-800" />
          <i className="w-3 h-3 rounded-sm bg-violet-600/30" />
          <i className="w-3 h-3 rounded-sm bg-violet-600/60" />
          <i className="w-3 h-3 rounded-sm bg-violet-600" />
          Goal
        </span>
      </div>
    </div>
  )
}

export default StudyCalendar