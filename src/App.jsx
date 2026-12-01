import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import Auth from './components/Auth'
import Timer from './components/Timer'
import StudyRooms from './components/StudyRooms'
import Leaderboard from './components/Leaderboard'
import Friends from './components/Friends'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setLoading(false)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  const username = session?.user.user_metadata.username || 'student'

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      {loading ? (
        <p>Loading...</p>
      ) : !session ? (
        <Auth />
      ) : (
        <div className="w-full max-w-md bg-slate-900 rounded-3xl p-8 shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">📚 StudyArena</h1>
              <p className="text-slate-400">Hi, {username}!</p>
            </div>
            <button
              onClick={() => supabase.auth.signOut()}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
            >
              Log out
            </button>
          </div>
          <Timer />
          <StudyRooms userId={session.user.id} username={username} />
          <Leaderboard />
          <Friends />
        </div>
      )}
    </div>
  )
}

export default App