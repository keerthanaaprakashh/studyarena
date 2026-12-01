import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

function Leaderboard() {
  const [rows, setRows] = useState([])
  const [message, setMessage] = useState('Loading...')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    supabase.rpc('get_leaderboard').then(({ data, error }) => {
      if (error) {
        setMessage(error.message)
        return
      }
      setRows(data)
      setMessage('')
    })
  }, [refresh])

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">🏆 Leaderboard</h2>
        <button
          onClick={() => setRefresh((count) => count + 1)}
          className="text-sm text-slate-400 hover:text-white cursor-pointer"
        >
          Refresh
        </button>
      </div>

      {message && <p className="text-amber-400">{message}</p>}

      <ul className="space-y-2">
        {rows.map((row, index) => (
          <li
            key={index}
            className={`flex justify-between rounded-xl px-4 py-3 ${
              row.is_me ? 'bg-violet-600' : 'bg-slate-800'
            }`}
          >
            <span>
              {index + 1}. {row.username}
              {row.is_me && ' (you)'}
            </span>
            <span className="text-sm">
              {row.xp} XP · Lv {Math.floor(row.xp / 100) + 1}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default Leaderboard