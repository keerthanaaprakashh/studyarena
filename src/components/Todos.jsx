import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

function Todos() {
  const [todos, setTodos] = useState([])
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let ignore = false

    supabase
      .from('todos')
      .select('id, title, done')
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (ignore) return
        if (error) {
          setError(error.message)
          return
        }
        setTodos(data)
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

  async function addTodo(event) {
    event.preventDefault()
    const clean = title.trim()
    if (!clean) return

    const saved = await run(supabase.from('todos').insert({ title: clean }))
    if (saved) setTitle('')
  }

  const left = todos.filter((todo) => !todo.done).length

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold text-lg">To-do list</h2>
        <span className="text-sm text-slate-400">{left} left</span>
      </div>

      <form onSubmit={addTodo} className="flex gap-2">
        <input
          type="text"
          placeholder="Add a task..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          className="min-w-0 flex-1 px-4 py-2 rounded-xl bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 cursor-pointer"
        >
          Add
        </button>
      </form>

      {error && <p className="mt-2 text-sm text-amber-400">{error}</p>}

      {todos.length === 0 && (
        <p className="mt-3 text-sm text-slate-400">
          Nothing yet. What will you tackle first?
        </p>
      )}

      <ul className="mt-3 space-y-2">
        {todos.map((todo) => (
          <li
            key={todo.id}
            className="pop-in flex items-center gap-3 bg-slate-800 rounded-xl px-3 py-2"
          >
            <input
              type="checkbox"
              checked={todo.done}
              onChange={() =>
                run(
                  supabase
                    .from('todos')
                    .update({ done: !todo.done })
                    .eq('id', todo.id),
                )
              }
              aria-label={todo.title}
            />
            <span
              className={`flex-1 min-w-0 break-words ${
                todo.done ? 'line-through text-slate-400' : ''
              }`}
            >
              {todo.title}
            </span>
            <button
              onClick={() => run(supabase.from('todos').delete().eq('id', todo.id))}
              className="text-sm text-red-400 cursor-pointer"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default Todos