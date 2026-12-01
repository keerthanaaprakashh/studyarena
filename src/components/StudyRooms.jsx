import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const ROOMS = ['Library', 'Coding', 'Exam Prep']

function StudyRooms({ userId, username }) {
  const [subject, setSubject] = useState('')
  const [room, setRoom] = useState(null)
  const [members, setMembers] = useState([])
  const [message, setMessage] = useState('')
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!room) return

    const channel = supabase.channel(`room:${room.name}`, {
      config: { private: true, presence: { key: userId } },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        setMembers(
          Object.entries(state).map(([id, entries]) => ({
            id,
            ...entries.at(-1),
          })),
        )
        setNow(Date.now())
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          setMessage('')
          await channel.track({
            username,
            subject: room.subject,
            joinedAt: room.joinedAt,
          })
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setMessage('Could not connect to the room. Leave and try again.')
        }
      })

    const clock = setInterval(() => setNow(Date.now()), 30000)

    return () => {
      clearInterval(clock)
      supabase.removeChannel(channel)
    }
  }, [room, userId, username])

  function joinRoom(name) {
    setMembers([])
    setMessage('Joining...')
    setRoom({ name, subject: subject.trim() || 'Studying', joinedAt: Date.now() })
  }

  function leaveRoom() {
    setRoom(null)
    setMembers([])
    setMessage('')
  }

  return (
    <div className="mt-8">
      <h2 className="font-semibold mb-3">🟢 Live Study Rooms</h2>

      {!room ? (
        <>
          <input
            type="text"
            placeholder="What are you studying?"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={40}
            className="w-full px-4 py-2 rounded-xl bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500"
          />
          <div className="grid grid-cols-3 gap-2 mt-3">
            {ROOMS.map((name) => (
              <button
                key={name}
                onClick={() => joinRoom(name)}
                className="bg-slate-800 hover:bg-violet-600 rounded-xl py-3 text-sm cursor-pointer"
              >
                {name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between mb-3">
            <p>
              {room.name} · {members.length} online
            </p>
            <button
              onClick={leaveRoom}
              className="text-sm text-red-400 cursor-pointer"
            >
              Leave
            </button>
          </div>

          {message && <p className="text-amber-400 text-sm">{message}</p>}

          <ul className="space-y-2">
            {members.map((member) => (
              <li
                key={member.id}
                className="flex justify-between gap-3 bg-slate-800 rounded-xl px-4 py-3"
              >
                <span>
                  {member.username}
                  {member.id === userId && ' (you)'}
                  <span className="block text-xs text-slate-400">
                    {member.subject}
                  </span>
                </span>
                <span className="text-sm text-slate-400">
                  {Math.max(0, Math.floor((now - member.joinedAt) / 60000))} min
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

export default StudyRooms