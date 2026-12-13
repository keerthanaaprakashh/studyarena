import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const MAX_TOPICS_AT_ONCE = 100
const INPUT =
  'w-full px-4 py-2 rounded-lg bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500'
const BUTTON =
  'px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 cursor-pointer disabled:opacity-50'

// One topic per line. Bullets and numbers at the start of a line are removed.
export function parseTopics(text) {
  const seen = new Set()
  const topics = []

  for (const line of text.split('\n')) {
    const title = line
      .replace(/^\s*(?:[-*\u2022]|\d+[.)])\s*/, '')
      .trim()
      .slice(0, 150)
    const key = title.toLowerCase()

    if (title && !seen.has(key)) {
      seen.add(key)
      topics.push(title)
    }
  }
  return topics
}

function Syllabus({ subjects = [] }) {
  const [topics, setTopics] = useState([])
  const [subject, setSubject] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let ignore = false

    supabase
      .from('syllabus_topics')
      .select('id, subject, title, done')
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .then(({ data, error }) => {
        if (ignore) return
        if (error) {
          setError(error.message)
          return
        }
        setTopics(data)
      })

    return () => {
      ignore = true
    }
  }, [refresh])

  async function run(query) {
    setError('')
    const { error } = await query
    if (error) setError(error.message)
    else setRefresh((count) => count + 1)
    return !error
  }

  async function addTopics(event) {
    event.preventDefault()
    setNote('')

    const name = subject.trim()
    const titles = parseTopics(text)

    if (!name) {
      setError('Choose a subject first.')
      return
    }
    if (titles.length === 0) {
      setError('Add at least one topic. Put each topic on its own line.')
      return
    }
    if (titles.length > MAX_TOPICS_AT_ONCE) {
      setError(`Add up to ${MAX_TOPICS_AT_ONCE} topics at a time.`)
      return
    }

    setBusy(true)
    const saved = await run(
      supabase
        .from('syllabus_topics')
        .insert(titles.map((title) => ({ subject: name, title }))),
    )
    setBusy(false)

    if (saved) {
      setText('')
      setNote(`Added ${titles.length} ${titles.length === 1 ? 'topic' : 'topics'} to ${name}.`)
    }
  }

  function deleteSyllabus(name) {
    if (!window.confirm(`Delete the whole ${name} syllabus?`)) return
    run(supabase.from('syllabus_topics').delete().eq('subject', name))
  }

  const groups = {}
  for (const topic of topics) {
    groups[topic.subject] = groups[topic.subject] || []
    groups[topic.subject].push(topic)
  }
  const names = Object.keys(groups).sort((a, b) => a.localeCompare(b))
  const suggestions = [...new Set([...subjects.map((item) => item.subject), ...names])]

  return (
    <div className="mt-6">
      <h2 className="font-bold text-lg mb-1">Syllabus</h2>
      <p className="text-sm text-slate-400 mb-4">
        Paste a subject's topics, then tick them off as you finish.
      </p>

      <form onSubmit={addTopics} className="space-y-2">
        <input
          list="syllabus-subjects"
          placeholder="Subject (for example: Maths)"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={30}
          className={INPUT}
        />
        <datalist id="syllabus-subjects">
          {suggestions.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <textarea
          placeholder={'Topics, one per line:\nLimits and continuity\nDerivatives\nIntegrals'}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          className={INPUT}
        />
        <button type="submit" disabled={busy} className={BUTTON}>
          {busy ? 'Adding...' : 'Add topics'}
        </button>
      </form>

      {note && <p className="mt-2 text-sm text-green-400">{note}</p>}
      {error && <p className="mt-2 text-sm text-amber-400">{error}</p>}

      {names.length === 0 && (
        <p className="mt-6 text-sm text-slate-400">
          No syllabus yet. Add the topics of one subject to start.
        </p>
      )}

      <div className="mt-6 space-y-4">
        {names.map((name) => {
          const list = groups[name]
          const done = list.filter((topic) => topic.done).length
          const percent = Math.round((done / list.length) * 100)

          return (
            <details
              key={name}
              open
              className="rounded-2xl border-2 border-slate-700 p-4"
            >
              <summary className="cursor-pointer list-none">
                <div className="flex justify-between gap-3">
                  <span className="font-bold break-words">{name}</span>
                  <span className="text-sm text-slate-400 shrink-0">
                    {done}/{list.length} ({percent}%)
                  </span>
                </div>
                <div className="h-2 mt-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-violet-600 transition-all"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </summary>

              {done === list.length && (
                <p className="mt-3 text-sm font-bold">
                  Whole syllabus covered. Purrfect!
                </p>
              )}

              <ul className="mt-3 space-y-1">
                {list.map((topic) => (
                  <li key={topic.id} className="flex items-start gap-3 py-1">
                    <input
                      type="checkbox"
                      checked={topic.done}
                      onChange={() =>
                        run(
                          supabase
                            .from('syllabus_topics')
                            .update({ done: !topic.done })
                            .eq('id', topic.id),
                        )
                      }
                      aria-label={topic.title}
                      className="mt-1"
                    />
                    <span
                      className={`flex-1 min-w-0 break-words ${
                        topic.done ? 'line-through text-slate-400' : ''
                      }`}
                    >
                      {topic.title}
                    </span>
                    <button
                      onClick={() =>
                        run(
                          supabase
                            .from('syllabus_topics')
                            .delete()
                            .eq('id', topic.id),
                        )
                      }
                      className="text-sm text-red-400 cursor-pointer"
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => deleteSyllabus(name)}
                className="mt-3 text-sm text-slate-400 underline cursor-pointer"
              >
                Delete whole {name} syllabus
              </button>
            </details>
          )
        })}
      </div>
    </div>
  )
}

export default Syllabus