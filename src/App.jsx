import { useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import { DEFAULT_CAT, usePrefs } from './lib/prefs'
import { useOnline } from './lib/useOnline'
import Auth from './components/Auth'
import ResetPassword from './components/ResetPassword'
import Timer from './components/Timer'
import StudyRooms from './components/StudyRooms'
import Classrooms from './components/Classrooms'
import Leaderboard from './components/Leaderboard'
import Friends from './components/Friends'
import Badges from './components/Badges'
import Settings, { Avatar } from './components/Settings'
import Todos from './components/Todos'
import Flashcards from './components/Flashcards'
import Syllabus from './components/Syllabus'
import StudyCalendar from './components/StudyCalendar'
import Logo from './components/Logo'
import CatCorner, { CatNote } from './components/CatCorner'
import './cursor.css'
import './restyle.css'

const TABS = [
  'Focus',
  'Calendar',
  'Syllabus',
  'Cards',
  'Classrooms',
  'Rooms',
  'Friends',
  'Badges',
]

const CARD =
  'cozy-card bg-slate-900 border-2 border-slate-700 rounded-3xl px-6 pb-6'
const MENU_ITEM =
  'block w-full text-left px-4 py-2 hover:bg-slate-800 cursor-pointer'

function getGoal() {
  return Math.max(10, Number(localStorage.getItem('dailyGoal')) || 60)
}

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
  const [recovering, setRecovering] = useState(false)
  const [theme, setTheme] = useState(getInitialTheme)
  const [tab, setTab] = useState('Focus')
  const [menuOpen, setMenuOpen] = useState(false)
  const [focusing, setFocusing] = useState(false)
  const [stats, setStats] = useState(null)
  const menuRef = useRef(null)

  const prefs = usePrefs()
  const online = useOnline(session?.user.id)
  const catName = prefs.cat.name.trim() || DEFAULT_CAT.name

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if (event === 'SIGNED_OUT') setRecovering(false)
      setSession(newSession)
      setLoading(false)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    function closeMenu(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', closeMenu)
    return () => document.removeEventListener('mousedown', closeMenu)
  }, [])

  const username = session?.user.user_metadata.username || 'student'
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  if (loading || !session || recovering) {
    return (
      <div className="app-bg min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4 p-4">
        {loading ? (
          <p>Loading...</p>
        ) : recovering && session ? (
          <ResetPassword onDone={() => setRecovering(false)} />
        ) : (
          <Auth />
        )}
        <button
          onClick={() => setTheme(nextTheme)}
          className="px-4 py-2 rounded-lg border border-slate-700 text-sm cursor-pointer"
        >
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    )
  }

  return (
    <div className="app-bg min-h-screen bg-slate-950 text-white">
      <header className="bg-slate-900 border-b-2 border-slate-700">
        <div className="max-w-5xl mx-auto px-4 pt-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Logo className="w-9 h-9 object-contain" />
              StudyArena
            </h1>

            <div className="flex items-center gap-3">
              {stats && (
                <span className="px-3 py-1 rounded-full bg-slate-800 text-sm font-bold">
                  Lv {stats.level} | {stats.streak} day streak
                </span>
              )}

              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  aria-label="Account menu"
                  className="rounded-full cursor-pointer hover:opacity-80"
                >
                  <Avatar user={session.user} />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-52 z-30 bg-slate-900 border border-slate-700 rounded-xl shadow-lg py-1">
                    <p className="px-4 py-2 text-sm text-slate-400 truncate">
                      {username}
                    </p>
                    <button
                      onClick={() => {
                        setTab('Settings')
                        setMenuOpen(false)
                      }}
                      className={MENU_ITEM}
                    >
                      Settings
                    </button>
                    <button
                      onClick={() => {
                        setTheme(nextTheme)
                        setMenuOpen(false)
                      }}
                      className={MENU_ITEM}
                    >
                      {theme === 'dark' ? 'Light mode' : 'Dark mode'}
                    </button>
                    <button
                      onClick={() => supabase.auth.signOut()}
                      className={`${MENU_ITEM} text-red-400`}
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <nav className="flex gap-2 mt-4 pb-3 overflow-x-auto">
            {TABS.map((name) => (
              <button
                key={name}
                onClick={() => setTab(name)}
                className={`px-4 py-1 rounded-full cursor-pointer ${
                  tab === name
                    ? 'bg-violet-600 font-bold'
                    : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                {name}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Tabs are hidden, not removed, so the timer and rooms keep running */}
      <main className="max-w-5xl mx-auto p-4 pb-40">
        <div
          className={
            tab === 'Focus'
              ? 'grid gap-5 items-start lg:grid-cols-[minmax(0,1fr)_20rem]'
              : 'hidden'
          }
        >
          <div className="min-w-0">
            <CatNote stats={stats} focusing={focusing} name={catName} />
            <div className={CARD}>
              <Timer
                // Planning, syllabus and flashcards count as studying, so they never wake the cat
                activeTab={
                  ['Cards', 'Calendar', 'Syllabus'].includes(tab) ? 'Focus' : tab
                }
                cat={prefs.cat}
                rules={prefs.rules}
                sites={prefs.sites}
                muted={prefs.muted}
                onFocusChange={setFocusing}
                onStatsChange={setStats}
              />
            </div>
          </div>
          <div className={CARD}>
            <Todos />
          </div>
        </div>

        <div className={tab === 'Calendar' ? 'max-w-xl mx-auto' : 'hidden'}>
          <div className={`${CARD} pt-0`}>
            <StudyCalendar
              daily={stats?.daily || {}}
              dailySubjects={stats?.dailySubjects || {}}
              goal={getGoal()}
            />
          </div>
        </div>

        <div className={tab === 'Syllabus' ? 'max-w-xl mx-auto' : 'hidden'}>
          <div className={`${CARD} pt-0`}>
            <Syllabus subjects={stats?.subjects || []} />
          </div>
        </div>

        <div className={tab === 'Cards' ? 'max-w-xl mx-auto' : 'hidden'}>
          <div className={CARD}>
            <Flashcards />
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
            <Friends userId={session.user.id} online={online} />
          </div>
        </div>

        <div className={tab === 'Badges' ? 'max-w-xl mx-auto' : 'hidden'}>
          <div className={`${CARD} pt-0`}>
            {stats && <Badges stats={stats} />}
          </div>
        </div>

        <div className={tab === 'Settings' ? 'max-w-xl mx-auto' : 'hidden'}>
          <div className={`${CARD} pt-0`}>
            <Settings
              user={session.user}
              theme={theme}
              setTheme={setTheme}
              prefs={prefs}
              focusing={focusing}
              level={stats?.level ?? 1}
            />
          </div>
        </div>
      </main>

      {tab !== 'Focus' && (
        <CatCorner
          stats={stats}
          focusing={focusing}
          cat={prefs.cat}
          name={catName}
        />
      )}
    </div>
  )
}

export default App