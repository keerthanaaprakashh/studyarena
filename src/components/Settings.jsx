import { useState } from 'react'
import { supabase } from '../lib/supabase'

const TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_SIZE = 2 * 1024 * 1024
const INPUT =
  'w-full px-4 py-2 rounded-lg bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500'
const BUTTON =
  'px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 cursor-pointer disabled:opacity-50'

export function avatarUrl(user) {
  const version = user.user_metadata.avatar_v
  if (!version) return null

  const { data } = supabase.storage
    .from('avatars')
    .getPublicUrl(`${user.id}/avatar`)
  return `${data.publicUrl}?v=${version}`
}

export function Avatar({ user, size = 40 }) {
  const url = avatarUrl(user)
  const name = user.user_metadata.username || 'student'

  return url ? (
    <img
      src={url}
      alt=""
      style={{ width: size, height: size }}
      className="rounded-full object-cover"
    />
  ) : (
    <div
      style={{ width: size, height: size }}
      className="rounded-full bg-violet-600 flex items-center justify-center font-bold"
    >
      {name[0].toUpperCase()}
    </div>
  )
}

function Settings({ user, theme, setTheme }) {
  const [name, setName] = useState(user.user_metadata.username || '')
  const [password, setPassword] = useState('')
  const [nameMsg, setNameMsg] = useState('')
  const [photoMsg, setPhotoMsg] = useState('')
  const [passMsg, setPassMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function saveName(event) {
    event.preventDefault()
    const clean = name.trim()
    if (!clean) return

    const { error } = await supabase.auth.updateUser({
      data: { username: clean },
    })
    setNameMsg(error ? error.message : 'Display name updated.')
  }

  async function uploadPhoto(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return

    if (!TYPES.includes(file.type)) {
      setPhotoMsg('Use a PNG, JPG or WebP image.')
      return
    }
    if (file.size > MAX_SIZE) {
      setPhotoMsg('Image must be under 2 MB.')
      return
    }

    setBusy(true)
    setPhotoMsg('Uploading...')

    const { error } = await supabase.storage
      .from('avatars')
      .upload(`${user.id}/avatar`, file, {
        upsert: true,
        contentType: file.type,
      })

    if (error) {
      setPhotoMsg(error.message)
    } else {
      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_v: Date.now() },
      })
      setPhotoMsg(updateError ? updateError.message : 'Photo updated.')
    }
    setBusy(false)
  }

  async function removePhoto() {
    setBusy(true)
    const { error } = await supabase.storage
      .from('avatars')
      .remove([`${user.id}/avatar`])

    if (error) {
      setPhotoMsg(error.message)
    } else {
      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_v: null },
      })
      setPhotoMsg(updateError ? updateError.message : 'Photo removed.')
    }
    setBusy(false)
  }

  async function changePassword(event) {
    event.preventDefault()
    const { error } = await supabase.auth.updateUser({ password })
    setPassMsg(error ? error.message : 'Password changed.')
    if (!error) setPassword('')
  }

  return (
    <div className="mt-6 space-y-8">
      <section>
        <h2 className="font-bold text-lg mb-3">Profile picture</h2>
        <div className="flex items-center gap-4">
          <Avatar user={user} size={72} />
          <div className="space-y-2">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={uploadPhoto}
              disabled={busy}
              className="block text-sm text-slate-400"
            />
            {user.user_metadata.avatar_v && (
              <button
                onClick={removePhoto}
                disabled={busy}
                className="text-sm text-red-400 cursor-pointer"
              >
                Remove photo
              </button>
            )}
          </div>
        </div>
        {photoMsg && <p className="mt-2 text-amber-400">{photoMsg}</p>}
      </section>

      <section>
        <h2 className="font-bold text-lg mb-3">Display name</h2>
        <form onSubmit={saveName} className="flex gap-2">
          <input
            className={INPUT}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={30}
            required
          />
          <button type="submit" className={BUTTON}>
            Save
          </button>
        </form>
        {nameMsg && <p className="mt-2 text-amber-400">{nameMsg}</p>}
      </section>

      <section>
        <h2 className="font-bold text-lg mb-3">Account</h2>
        <p className="text-slate-400 mb-3">Email: {user.email}</p>
        <form onSubmit={changePassword} className="flex gap-2">
          <input
            className={INPUT}
            type="password"
            placeholder="New password (at least 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
          <button type="submit" className={BUTTON}>
            Change
          </button>
        </form>
        {passMsg && <p className="mt-2 text-amber-400">{passMsg}</p>}
      </section>

      <section>
        <h2 className="font-bold text-lg mb-3">Appearance</h2>
        <div className="flex gap-2">
          {['light', 'dark'].map((name) => (
            <button
              key={name}
              onClick={() => setTheme(name)}
              className={`px-5 py-2 rounded-lg capitalize cursor-pointer ${
                theme === name ? 'bg-violet-600' : 'bg-slate-800'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

export default Settings