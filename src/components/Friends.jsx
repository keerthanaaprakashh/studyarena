import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

function Friends() {
  const [email, setEmail] = useState('')
  const [requests, setRequests] = useState([])
  const [message, setMessage] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    supabase.rpc('get_friend_requests').then(({ data, error }) => {
      if (error) {
        setMessage(error.message)
        return
      }
      setRequests(data)
    })
  }, [refresh])

  async function sendRequest(event) {
    event.preventDefault()
    const { data, error } = await supabase.rpc('send_friend_request', {
      friend_email: email,
    })
    setMessage(error ? error.message : data)
    if (!error) setEmail('')
  }

  async function respond(id, accept) {
    const { error } = await supabase.rpc('respond_to_request', {
      request_id: id,
      accept,
    })
    if (error) {
      setMessage(error.message)
      return
    }
    setMessage(accept ? 'Friend added! Refresh the leaderboard.' : 'Request declined.')
    setRefresh((count) => count + 1)
  }

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">👥 Friends</h2>
        <button
          onClick={() => setRefresh((count) => count + 1)}
          className="text-sm text-slate-400 hover:text-white cursor-pointer"
        >
          Check requests
        </button>
      </div>

      <form onSubmit={sendRequest} className="flex gap-2">
        <input
          type="email"
          placeholder="Friend's email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="min-w-0 flex-1 px-4 py-2 rounded-xl bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 cursor-pointer"
        >
          Add
        </button>
      </form>

      {message && <p className="mt-2 text-sm text-amber-400">{message}</p>}

      <ul className="mt-3 space-y-2">
        {requests.map((request) => (
          <li
            key={request.id}
            className="flex items-center justify-between bg-slate-800 rounded-xl px-4 py-3"
          >
            <span>{request.username}</span>
            <div className="flex gap-3 text-sm">
              <button
                onClick={() => respond(request.id, true)}
                className="text-green-400 cursor-pointer"
              >
                Accept
              </button>
              <button
                onClick={() => respond(request.id, false)}
                className="text-red-400 cursor-pointer"
              >
                Decline
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default Friends