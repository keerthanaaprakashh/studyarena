import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import FriendChat from './FriendChat'

function Friends({ userId, online }) {
  const [email, setEmail] = useState('')
  const [requests, setRequests] = useState([])
  const [friends, setFriends] = useState([])
  const [chatWith, setChatWith] = useState(null)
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

    supabase.rpc('get_friends').then(({ data, error }) => {
      if (error) {
        setMessage(error.message)
        return
      }
      setFriends(data)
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
    setMessage(accept ? 'Friend added!' : 'Request declined.')
    setRefresh((count) => count + 1)
  }

  if (chatWith) {
    return (
      <FriendChat
        userId={userId}
        friend={chatWith}
        isOnline={online.has(chatWith.id)}
        onBack={() => setChatWith(null)}
      />
    )
  }

  const sortedFriends = [...friends].sort(
    (a, b) =>
      Number(online.has(b.id)) - Number(online.has(a.id)) ||
      a.username.localeCompare(b.username),
  )
  const onlineCount = friends.filter((friend) => online.has(friend.id)).length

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

      <h3 className="font-semibold mt-6 mb-2 text-sm text-slate-400">
        Your friends · {onlineCount} online
      </h3>

      {friends.length === 0 && (
        <p className="text-slate-400 text-sm">No friends yet. Add one by email.</p>
      )}

      <ul className="space-y-2">
        {sortedFriends.map((friend) => {
          const isOnline = online.has(friend.id)

          return (
            <li
              key={friend.id}
              className="flex items-center justify-between bg-slate-800 rounded-xl px-4 py-3"
            >
              <span className="flex items-center gap-2">
                <span
                  className={`inline-block w-2.5 h-2.5 rounded-full ${
                    isOnline ? 'bg-green-400' : 'bg-slate-700'
                  }`}
                />
                {friend.username}
                <span className="text-xs text-slate-400">
                  {isOnline ? 'online' : 'offline'}
                </span>
              </span>
              <button
                onClick={() => setChatWith(friend)}
                className="text-sm underline cursor-pointer"
              >
                Chat
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default Friends