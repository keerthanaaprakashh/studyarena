import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

function ClassroomChat({ roomId, userId }) {
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const listRef = useRef(null)

  useEffect(() => {
    let ignore = false

    supabase
      .from('classroom_messages')
      .select('*, classroom_posts(id)')
      .eq('classroom_id', roomId)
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
  }, [roomId, refresh])

  useEffect(() => {
    const channel = supabase
      .channel(`chat:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'classroom_messages',
          filter: `classroom_id=eq.${roomId}`,
        },
        () => setRefresh((count) => count + 1),
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRefresh((count) => count + 1)
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomId])

  const lastId = messages.at(-1)?.id

  useEffect(() => {
    const list = listRef.current
    list.scrollTop = list.scrollHeight
  }, [lastId])

  async function sendMessage(event) {
    event.preventDefault()
    const body = text.trim()
    if (!body) return

    setText('')
    setError('')
    const { error } = await supabase
      .from('classroom_messages')
      .insert({ classroom_id: roomId, body })

    if (error) {
      setText(body)
      setError(error.message)
      return
    }
    setRefresh((count) => count + 1)
  }

  async function saveToPosts(id) {
    const { error } = await supabase.rpc('export_message', { message_id: id })

    if (error) {
      setError(error.message)
      return
    }
    setRefresh((count) => count + 1)
  }

  return (
    <div className="mt-4">
      <ul ref={listRef} className="h-96 overflow-y-auto space-y-3 pr-1">
        {messages.length === 0 && (
          <li className="text-slate-400">No messages yet.</li>
        )}

        {messages.map((message) => {
          const isMine = message.user_id === userId
          const isSaved = [message.classroom_posts].flat().some(Boolean)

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
                <p className="text-xs font-bold">{message.author}</p>
                <p className="whitespace-pre-wrap break-words">{message.body}</p>
              </div>
              <button
                onClick={() => saveToPosts(message.id)}
                disabled={isSaved}
                className="mt-1 text-xs text-slate-400 underline cursor-pointer disabled:no-underline disabled:cursor-default"
              >
                {isSaved ? 'Saved to Posts' : 'Save to Posts'}
              </button>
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

export default ClassroomChat