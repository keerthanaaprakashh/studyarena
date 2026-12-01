import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Classroom from './ClassroomView'

const INPUT =
  'w-full px-4 py-2 rounded-lg bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500'
const BUTTON =
  'px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 cursor-pointer'

function Classrooms({ userId }) {
  const [rooms, setRooms] = useState([])
  const [selected, setSelected] = useState(null)
  const [name, setName] = useState('')
  const [topic, setTopic] = useState('')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    supabase
      .from('classrooms')
      .select('id, name, topic, join_code')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          setMessage(error.message)
          return
        }
        setRooms(data)
      })
  }, [refresh])

  async function createRoom(event) {
    event.preventDefault()
    const { error } = await supabase.rpc('create_classroom', {
      room_name: name,
      room_topic: topic,
    })
    if (error) {
      setMessage(error.message)
      return
    }
    setName('')
    setTopic('')
    setMessage('Classroom created.')
    setRefresh((count) => count + 1)
  }

  async function joinRoom(event) {
    event.preventDefault()
    const { data, error } = await supabase.rpc('join_classroom', { code })
    if (error) {
      setMessage(error.message)
      return
    }
    setMessage(data ? 'You joined the classroom.' : 'Invalid code.')
    if (data) setCode('')
    setRefresh((count) => count + 1)
  }

  if (selected) {
    return (
      <Classroom
        room={selected}
        userId={userId}
        onBack={() => setSelected(null)}
      />
    )
  }

  return (
    <div className="mt-6">
      <h2 className="font-bold text-lg mb-3">My classrooms</h2>

      {rooms.length === 0 && (
        <p className="text-slate-400">Create a classroom or join one with a code.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {rooms.map((room) => (
          <button
            key={room.id}
            onClick={() => setSelected(room)}
            className="text-left bg-slate-800 hover:bg-slate-700 rounded-xl p-4 cursor-pointer"
          >
            <p className="font-bold">{room.name}</p>
            <p className="text-sm text-slate-400">{room.topic}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 mt-8">
        <form onSubmit={createRoom} className="space-y-2">
          <h3 className="font-bold">Create</h3>
          <input
            className={INPUT}
            placeholder="Classroom name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            required
          />
          <input
            className={INPUT}
            placeholder="Topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={60}
            required
          />
          <button type="submit" className={BUTTON}>
            Create classroom
          </button>
        </form>

        <form onSubmit={joinRoom} className="space-y-2">
          <h3 className="font-bold">Join</h3>
          <input
            className={INPUT}
            placeholder="Join code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <button type="submit" className={BUTTON}>
            Join classroom
          </button>
        </form>
      </div>

      {message && <p className="mt-4 text-amber-400">{message}</p>}
    </div>
  )
}

export default Classrooms
