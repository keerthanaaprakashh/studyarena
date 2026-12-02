import { useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import Auth from './components/Auth'
import Timer from './components/Timer'
import StudyRooms from './components/StudyRooms'
import Classrooms from './components/Classrooms'
import Leaderboard from './components/Leaderboard'
import Friends from './components/Friends'
import Settings, { Avatar } from './components/Settings'

const TABS = ['Focus', 'Classrooms', 'Rooms', 'Friends']

const CARD = 'bg-slate-900 border border-slate-700 rounded-2xl px-6 pb-6'
const MENU_ITEM =
  'block w-full text-left px-4 py-2 hover:bg-slate-800 cursor-pointer'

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
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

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

  if (loading || !session) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4 p-4">
        {loading ? <p>Loading...</p> : <Auth />}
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
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="bg-slate-900 border-b border-slate-700">
        <div className="max-w-5xl mx-auto px-4 pt-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl font-bold">StudyArena</h1>

            <div className="relative" ref={menuRef}>