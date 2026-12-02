import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import Auth from './components/Auth'
import Timer from './components/Timer'
import StudyRooms from './components/StudyRooms'
import Classrooms from './components/Classrooms'
import Leaderboard from './components/Leaderboard'
import Friends from './components/Friends'
import Settings, { Avatar } from './components/Settings'

const TABS = ['Focus', 'Classrooms', 'Rooms', 'Friends', 'Settings']

const CARD = 'bg-slate-900 border border-slate-700 rounded-2xl px-6 pb-6'

function getInitialTheme() {
  const saved = localStorage.getItem('theme')
  if (saved) return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [theme, setTheme] = useState(getInitialTheme)
  const [tab, setTab] = useState('Focus')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setLoading(false)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  const username = session?.user.user_metadata.username || 'student'

  const themeButton = (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="px-4 py-2 rounded-lg border border-slate-700 text-sm cursor-pointer"
    >
      {theme === 'dark' ? 'Light mode' : 'Dark mode'}
    </button>
  )

  if (loading || !session) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4 p-4">
        {loading ? <p>Loading...</p> : <Auth />}
        {themeButton}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="bg-slate-900 border-b border-slate-700">
        <div className="max-w-5xl mx-auto px-4 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar user={session.user} />
              <div>
                <h1 className="text-xl font-bold">StudyArena</h1>
                <p className="text-sm text-slate-400">
                  Signed in as {username}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              {themeButton}
              <button
                onClick={() => supabase.auth.signOut()}
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm cursor-pointer"
              >
                Log out
              </button>
            </div>
          </div>

          <nav className="flex gap-6 mt-4 overflow-x-auto">
            {TABS.map((name) => (
              <button
                key={name}
                onClick={() => setTab(name)}
                className={`pb-3 border-b-2 cursor-pointer ${
                  tab === name
                    ? 'border-violet-500 font-bold'
                    : 'border-transparent text-slate-400'
                }`}
              >
                {name}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Tabs are hidden, not removed, so the timer and rooms keep running */}
      <main className="max-w-5xl mx-auto p-4">
        <div className={tab === 'Focus' ? 'max-w-xl mx-auto' : 'hidden'}>
          <div className={CARD}>
            <Timer />
          </div>
        </div>

        <div className={tab === 'Classrooms' ? 'max-w-3xl mx-auto' : 'hidden'}>
          <div className={CARD}>
            <Classrooms userId={session.user.id} />
          </div>
        </div>

        <div className={tab === 'Rooms' ? 'max-w-xl mx-auto' : 'hidden'}>
          <div className={CARD}>
            <StudyRooms userId={session.user.id} username={username} />
          </div>
        </div>

        <div
          className={
            tab === 'Friends' ? 'grid gap-4 md:grid-cols-2 items-start' : 'hidden'
          }
        >
          <div className={CARD}>
            <Leaderboard />
          </div>
          <div className={CARD}>
            <Friends />
          </div>
        </div>

        <div className={tab === 'Settings' ? 'max-w-xl mx-auto' : 'hidden'}>
          <div className={`${CARD} pt-0`}>
            <Settings user={session.user} theme={theme} setTheme={setTheme} />
          </div>
        </div>
      </main>
    </div>
  )
}

export default App