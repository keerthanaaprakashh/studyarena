export function calculateStats(rows) {
  const minutesByDay = {}
  const minutesBySubject = {}
  const daily = {}
  const dailySubjects = {}
  const dayStarts = new Set()
  let longestSession = 0
  let earlyBird = false
  let nightOwl = false

  for (const row of rows) {
    const completed = new Date(row.completed_at)
    const day = completed.toDateString()
    const key = `${completed.getFullYear()}-${String(completed.getMonth() + 1).padStart(2, '0')}-${String(completed.getDate()).padStart(2, '0')}`
    const subject = row.subject || 'General'

    minutesByDay[day] = (minutesByDay[day] || 0) + row.minutes
    daily[key] = (daily[key] || 0) + row.minutes
    dailySubjects[key] = dailySubjects[key] || {}
    dailySubjects[key][subject] = (dailySubjects[key][subject] || 0) + row.minutes
    dayStarts.add(
      new Date(
        completed.getFullYear(),
        completed.getMonth(),
        completed.getDate(),
      ).getTime(),
    )

    minutesBySubject[subject] = (minutesBySubject[subject] || 0) + row.minutes

    longestSession = Math.max(longestSession, row.minutes)

    const hour = completed.getHours()
    if (hour >= 4 && hour < 7) earlyBird = true
    if (hour >= 23 || hour < 4) nightOwl = true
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

  // Longest run of consecutive study days ever
  let bestStreak = 0
  let run = 0
  let previous = null
  for (const start of [...dayStarts].sort((a, b) => a - b)) {
    const nextDay =
      previous !== null && Math.round((start - previous) / 86400000) === 1
    run = nextDay ? run + 1 : 1
    bestStreak = Math.max(bestStreak, run)
    previous = start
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

  const subjects = Object.entries(minutesBySubject)
    .map(([subject, minutes]) => ({ subject, minutes }))
    .sort((a, b) => b.minutes - a.minutes)

  return {
    sessions: rows.length,
    minutes: totalMinutes,
    xp: totalMinutes,
    level: Math.floor(totalMinutes / 100) + 1,
    streak,
    bestStreak,
    bestDay: Math.max(0, ...Object.values(minutesByDay)),
    longestSession,
    subjectCount: subjects.length,
    earlyBird,
    nightOwl,
    week,
    daily,
    dailySubjects,
    subjects,
    today: minutesByDay[new Date().toDateString()] || 0,
  }
}