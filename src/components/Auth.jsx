import { useState } from 'react'
import { supabase } from '../lib/supabase'
import Logo from './Logo'

function Auth() {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const isSignUp = mode === 'signup'
  const isForgot = mode === 'forgot'

  function changeMode(next) {
    setMode(next)
    setMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')

    if (isForgot) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      })
      setMessage(
        error
          ? error.message
          : 'If that account exists, a reset link is on its way. Check your email.',
      )
      setBusy(false)
      return
    }

    const { data, error } = isSignUp
      ? await supabase.auth.signUp({
          email,
          password,
          options: { data: { username } },
        })
      : await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setMessage(error.message)
    } else if (isSignUp && !data.session) {
      setMessage('Check your email to confirm your account.')
    }

    setBusy(false)
  }

  const inputStyle =
    'w-full px-4 py-3 rounded-xl bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500'

  return (
    <div className="w-full max-w-md bg-slate-900 rounded-3xl p-8 shadow-xl">
      <h1 className="text-3xl font-bold flex items-center justify-center gap-3">
        <Logo className="w-12 h-12 object-contain" />
        StudyArena
      </h1>
      <p className="text-slate-400 mt-1 text-center">
        {isForgot
          ? 'Reset your password'
          : isSignUp
            ? 'Create your account'
            : 'Welcome back'}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        {isSignUp && (
          <input
            className={inputStyle}
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        )}
        <input
          className={inputStyle}
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        {!isForgot && (
          <input
            className={inputStyle}
            type="password"
            placeholder="Password (at least 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 font-semibold cursor-pointer disabled:opacity-50"
        >
          {busy
            ? 'Please wait...'
            : isForgot
              ? 'Send reset link'
              : isSignUp
                ? 'Sign Up'
                : 'Log In'}
        </button>
      </form>

      {message && <p className="mt-4 text-center text-amber-400">{message}</p>}

      {mode === 'login' && (
        <button
          onClick={() => changeMode('forgot')}
          className="w-full mt-4 text-sm text-slate-400 hover:text-white cursor-pointer"
        >
          Forgot password?
        </button>
      )}

      <button
        onClick={() => changeMode(mode === 'login' ? 'signup' : 'login')}
        className="w-full mt-4 text-slate-400 hover:text-white cursor-pointer"
      >
        {isForgot
          ? 'Back to log in'
          : isSignUp
            ? 'Already have an account? Log in'
            : "Don't have an account? Sign up"}
      </button>
    </div>
  )
}

export default Auth