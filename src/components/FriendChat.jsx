import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

function FriendChat({ userId, friend, isOnline, onBack }) {
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const listRef = useRef(null)

  useEffect(() => {
    let ignore = false

    supabase
      .from('friend_messages')
      .select('*')
      .or(
        `and(sender_id.eq.${userId},recipient_id.eq.${friend.id}),and(sender_id.eq.${friend.id},recipient_id.eq.${userId})`,
      )
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        if (ignore) return
        if (error) {
          setError(error.message)
          return
        }
        setMessages(data.reverse())
      })

    return () => {
      ignore = true
    }
  }, [userId, friend.id, refresh])

  useEffect(() => {
    const channel = supabase
      .channel(`dm:${friend.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'friend_messages' },
        () => setRefresh((count) => count + 1),
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRefresh((count) => count + 1)
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [friend.id])

  const lastId = messages.at(-1)?.id

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [lastId])

  async function sendMessage(event) {
    event.preventDefault()
    const body = text.trim()
    if (!body) return

    setText('')
    setError('')
    const { error } = await supabase
      .from('friend_messages')
      .insert({ recipient_id: friend.id, body })

    if (error) {
      setText(body)
      setError(error.message)
      return
    }
    setRefresh((count) => count + 1)
  }

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={onBack}
          className="text-sm text-slate-400 hover:text-white cursor-pointer"
        >
          ← Friends
        </button>
        <p className="font-semibold flex items-center gap-2">
          <span
            className={`inline-block w-2.5 h-2.5 rounded-full ${
              isOnline ? 'bg-green-400' : 'bg-slate-700'
            }`}
          />
          {friend.username}
        </p>
      </div>

      <ul ref={listRef} className="h-80 overflow-y-auto space-y-3 pr-1">
        {messages.length === 0 && (
          <li className="text-slate-400">No messages yet. Say hi!</li>
        )}

        {messages.map((message) => {
          const isMine = message.sender_id === userId

          return (
            <li
              key={message.id}
              className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-xl px-4 py-2 ${
                  isMine ? 'bg-violet-600' : 'bg-slate-800'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{message.body}</p>
              </div>
              <span className="mt-1 text-xs text-slate-400">
                {new Date(message.created_at).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </li>
          )
        })}
      </ul>

      {error && <p className="mt-2 text-amber-400">{error}</p>}

      <form onSubmit={sendMessage} className="flex gap-2 mt-3">
        <input
          placeholder="Type a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          className="min-w-0 flex-1 px-4 py-2 rounded-lg bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 cursor-pointer"
        >
          Send
        </button>
      </form>
    </div>
  )
}

export default FriendChat