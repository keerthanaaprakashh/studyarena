import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { TAB_OPTIONS } from '../lib/prefs'
import { ACCESSORY_LEVELS, COLOR_LEVELS } from '../lib/unlocks'
import {
  CURSOR_COLORS,
  DEFAULT_CURSOR,
  applyCursor,
  getSavedCursor,
  pawDataUrl,
  saveCursor,
} from '../lib/cursor'
import { ACCESSORIES, CAT_COLORS } from './Cat'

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

function SiteList({ title, hint, kind, list, onAdd, onRemove }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    const problem = onAdd(kind, value)
    setError(problem)
    if (!problem) setValue('')
  }

  return (
    <div>
      <p className="text-sm font-bold">{title}</p>
      <p className="text-xs text-slate-400 mb-2">{hint}</p>

      <form onSubmit={submit} className="flex gap-2">
        <input
          className={INPUT}
          placeholder="youtube.com or a full link"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={120}
        />
        <button type="submit" className={BUTTON}>
          Add
        </button>
      </form>

      {error && <p className="mt-1 text-sm text-amber-400">{error}</p>}

      <ul className="flex flex-wrap gap-2 mt-2">
        {list.map((site) => (
          <li
            key={site}
            className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 text-sm"
          >
            <span className="break-all">{site}</span>
            <button
              type="button"
              onClick={() => onRemove(kind, site)}
              aria-label={`Remove ${site}`}
              className="text-red-400 cursor-pointer"
            >
              x
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Settings({ user, theme, setTheme, prefs, focusing, level }) {
  const {
    cat,
    updateCat,
    rules,
    updateRules,
    toggleAllowedTab,
    sites,
    addSite,
    removeSite,
    setUnlisted,
    muted,
    toggleMuted,
  } = prefs

  const [name, setName] = useState(user.user_metadata.username || '')
  const [password, setPassword] = useState('')
  const [nameMsg, setNameMsg] = useState('')
  const [photoMsg, setPhotoMsg] = useState('')
  const [passMsg, setPassMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [cursor, setCursor] = useState(getSavedCursor)

  function updateCursor(patch) {
    const next = { ...cursor, ...patch }
    setCursor(next)
    saveCursor(next)
    applyCursor(next)
  }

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
        <h2 className="font-bold text-lg mb-3">Customise cat</h2>

        <div className="space-y-4">
          <label className="block text-sm text-slate-400">
            Name
            <input
              value={cat.name}
              onChange={(e) => updateCat({ name: e.target.value })}
              maxLength={15}
              className={`${INPUT} mt-1`}
            />
          </label>

          <div>
            <p className="text-sm text-slate-400 mb-2">
              Fur colour (more unlock as you level up)
            </p>
            <div className="flex gap-3">
              {CAT_COLORS.map((option) => {
                const need = COLOR_LEVELS[option.value]
                const locked = level < need

                return (
                  <button
                    key={option.value}
                    onClick={() => updateCat({ color: option.value })}
                    disabled={locked}
                    aria-label={option.name}
                    title={
                      locked
                        ? `${option.name} unlocks at level ${need}`
                        : option.name
                    }
                    style={{ background: option.value }}
                    className={`w-9 h-9 rounded-full border-2 cursor-pointer ${
                      locked ? 'opacity-30' : ''
                    } ${
                      cat.color === option.value
                        ? 'border-violet-500 ring-2 ring-violet-500'
                        : 'border-slate-700'
                    }`}
                  />
                )
              })}
            </div>
          </div>

          <div>
            <p className="text-sm text-slate-400 mb-2">Accessory</p>
            <div className="flex flex-wrap gap-2">
              {ACCESSORIES.map((option) => {
                const need = ACCESSORY_LEVELS[option]
                const locked = level < need

                return (
                  <button
                    key={option}
                    onClick={() => updateCat({ accessory: option })}
                    disabled={locked}
                    title={locked ? `Unlocks at level ${need}` : option}
                    className={`px-4 py-1 rounded-full text-sm cursor-pointer ${
                      cat.accessory === option
                        ? 'bg-violet-600'
                        : 'bg-slate-800 text-slate-300'
                    } ${locked ? 'opacity-40' : ''}`}
                  >
                    {option}
                    {locked && ` (Lv ${need})`}
                  </button>
                )
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={muted} onChange={toggleMuted} />
            Mute meows
          </label>
        </div>
      </section>

      <section>
        <h2 className="font-bold text-lg mb-3">Cursor</h2>

        <div className="flex items-center gap-4">
          <div className="w-16 h-16 shrink-0 rounded-xl bg-slate-800 flex items-center justify-center">
            <img
              src={pawDataUrl(cursor.color, cursor.size)}
              alt="Cursor preview"
              style={{ width: cursor.size, height: cursor.size }}
            />
          </div>

          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {CURSOR_COLORS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => updateCursor({ color: option.value })}
                  aria-label={option.name}
                  title={option.name}
                  style={{ background: option.value }}
                  className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                    cursor.color.toLowerCase() === option.value
                      ? 'border-violet-500 ring-2 ring-violet-500'
                      : 'border-slate-700'
                  }`}
                />
              ))}
              <label
                title="Pick any colour"
                className="flex items-center gap-1 text-xs text-slate-400 cursor-pointer"
              >
                <input
                  type="color"
                  value={cursor.color}
                  onChange={(e) => updateCursor({ color: e.target.value })}
                  className="w-8 h-8 p-0 border-0 bg-transparent"
                />
                Custom
              </label>
            </div>

            <label className="flex items-center gap-3 text-sm text-slate-400">
              Size
              <input
                type="range"
                min="20"
                max="40"
                step="2"
                value={cursor.size}
                onChange={(e) => updateCursor({ size: Number(e.target.value) })}
                className="w-36 accent-violet-600"
              />
              {cursor.size}px
            </label>
          </div>
        </div>

        <button
          onClick={() => updateCursor(DEFAULT_CURSOR)}
          className="mt-3 text-sm text-slate-400 underline cursor-pointer"
        >
          Reset cursor
        </button>
      </section>

      <section>
        <h2 className="font-bold text-lg mb-3">Focus rules</h2>

        <fieldset disabled={focusing} className="space-y-4">
          <label className="flex items-start gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={rules.leaveEnabled}
              onChange={(e) => updateRules({ leaveEnabled: e.target.checked })}
              className="mt-1"
            />
            Wake the cat if I leave this page (another browser tab, window or app)
          </label>

          <label className="block text-sm text-slate-400">
            Grace period (seconds, 0 = strict)
            <input
              type="number"
              min="0"
              max="300"
              value={rules.grace}
              disabled={!rules.leaveEnabled}
              onChange={(e) =>
                updateRules({
                  grace: Math.min(300, Math.max(0, Number(e.target.value) || 0)),
                })
              }
              className={`${INPUT} mt-1 w-28 disabled:opacity-50`}
            />
          </label>

          <div>
            <p className="text-sm text-slate-400 mb-2">
              Allowed StudyArena tabs while focusing
            </p>
            <div className="flex flex-wrap gap-4">
              {TAB_OPTIONS.map((tabName) => (
                <label
                  key={tabName}
                  className="flex items-center gap-2 text-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={rules.allowedTabs.includes(tabName)}
                    onChange={() => toggleAllowedTab(tabName)}
                  />
                  {tabName}
                </label>
              ))}
            </div>
          </div>
        </fieldset>

        {focusing && (
          <p className="mt-3 text-xs text-slate-400">
            Rules can't be changed while {cat.name || 'your cat'} is asleep.
          </p>
        )}
      </section>

      <section>
        <h2 className="font-bold text-lg mb-1">Browser tabs</h2>
        <p className="text-sm text-slate-400 mb-3">
          Needs the StudyArena Tab Guard extension in desktop Chrome. While it is
          connected, the Timer shows "Tab guard is on", and these lists replace the
          "leave this page" rule above.
        </p>

        <fieldset disabled={focusing} className="space-y-5">
          <SiteList
            title="Study sites"
            hint="The cat keeps sleeping on these. For YouTube, add the exact video or playlist link."
            kind="study"
            list={sites.study}
            onAdd={addSite}
            onRemove={removeSite}
          />

          <SiteList
            title="Entertainment sites"
            hint="Opening one of these wakes the cat. They are fine during breaks."
            kind="fun"
            list={sites.fun}
            onAdd={addSite}
            onRemove={removeSite}
          />

          <div>
            <p className="text-sm font-bold mb-1">Sites on neither list</p>
            <div className="space-y-1 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="unlisted"
                  checked={sites.unlisted === 'wake'}
                  onChange={() => setUnlisted('wake')}
                />
                Wake the cat (strict)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="unlisted"
                  checked={sites.unlisted === 'ignore'}
                  onChange={() => setUnlisted('ignore')}
                />
                Ignore them
              </label>
            </div>
          </div>
        </fieldset>

        {focusing && (
          <p className="mt-3 text-xs text-slate-400">
            Lists can't be changed while {cat.name || 'your cat'} is asleep.
          </p>
        )}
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
          {['light', 'dark'].map((themeName) => (
            <button
              key={themeName}
              onClick={() => setTheme(themeName)}
              className={`px-5 py-2 rounded-lg capitalize cursor-pointer ${
                theme === themeName ? 'bg-violet-600' : 'bg-slate-800'
              }`}
            >
              {themeName}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

export default Settings