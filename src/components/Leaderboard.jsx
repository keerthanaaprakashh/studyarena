import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const TABS = {
  Everyone: 'get_leaderboard',
  Friends: 'get_friends_leaderboard',
}

function Leaderboard() {
  const [tab, setTab] = useState('Everyone')
  const [rows, setRows] = useState([])
  const [message, setMessage] = useState('Loading...')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let ignore = false

    supabase.rpc(TABS[tab]).then(({ data, error }) => {
      if (ignore) return
      if (error) {
        setMessage(error.message)
        return
      }
      setRows(data)
      setMessage('')
    })

    return () => {
      ignore = true
    }
  }, [tab, refresh])

  function changeTab(name) {
    if (name === tab) return
    setRows([])
    setMessage('Loading...')
    setTab(name)
  }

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

      <div className="flex gap-2 mb-3">
        {Object.keys(TABS).map((name) => (
          <button
            key={name}
            onClick={() => changeTab(name)}
            className={`px-4 py-1 rounded-full text-sm cursor-pointer ${
              tab === name ? 'bg-violet-600' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {name}
          </button>
        ))}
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