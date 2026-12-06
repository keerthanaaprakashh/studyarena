import { useState } from 'react'
import { supabase } from '../lib/supabase'

function ResetPassword({ onDone }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    if (password !== confirm) {
      setMessage('Passwords do not match.')
      return
    }

    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)

    if (error) {
      setMessage(error.message)
      return
    }
    onDone()
  }

  const inputStyle =
    'w-full px-4 py-3 rounded-xl bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500'

  return (
    <div className="w-full max-w-md bg-slate-900 rounded-3xl p-8 shadow-xl">
      <h1 className="text-2xl font-bold text-center">Choose a new password</h1>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <input
          className={inputStyle}
          type="password"
          placeholder="New password (at least 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
        <input
          className={inputStyle}
          type="password"
          placeholder="Confirm new password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          minLength={6}
          required
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 font-semibold cursor-pointer disabled:opacity-50"
        >
          {busy ? 'Please wait...' : 'Save new password'}
        </button>
      </form>

      {message && <p className="mt-4 text-center text-amber-400">{message}</p>}
    </div>
  )
}

export default ResetPassword