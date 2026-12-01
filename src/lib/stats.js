export function calculateStats(rows) {
  const minutesByDay = {}

  for (const row of rows) {
    const day = new Date(row.completed_at).toDateString()
    minutesByDay[day] = (minutesByDay[day] || 0) + row.minutes
  }

  const totalMinutes = rows.reduce((total, row) => total + row.minutes, 0)

  // A streak stays alive if you studied today or yesterday
  const date = new Date()
  if (!minutesByDay[date.toDateString()]) {
    date.setDate(date.getDate() - 1)
  }

  let streak = 0
  while (minutesByDay[date.toDateString()]) {
    streak += 1
    date.setDate(date.getDate() - 1)
  }

  const week = []
  for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
    const day = new Date()
    day.setDate(day.getDate() - daysAgo)
    week.push({
      day: day.toLocaleDateString('en-IN', { weekday: 'short' }),
      minutes: minutesByDay[day.toDateString()] || 0,
    })
  }

  return {
    sessions: rows.length,
    minutes: totalMinutes,
    xp: totalMinutes,
    level: Math.floor(totalMinutes / 100) + 1,
    streak,
    week,
  }
}