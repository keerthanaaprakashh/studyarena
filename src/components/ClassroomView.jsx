import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import ClassroomChat from './ClassroomChat'

const BUCKET = 'classroom-files'
const MAX_SIZE = 10 * 1024 * 1024

function ClassroomView({ room, userId, onBack }) {
  const [view, setView] = useState('Posts')
  const [posts, setPosts] = useState([])
  const [body, setBody] = useState('')
  const [file, setFile] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    supabase
      .from('classroom_posts')
      .select('*')
      .eq('classroom_id', room.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          setMessage(error.message)
          return
        }
        setPosts(data)
      })
  }, [room.id, refresh])

  function changeView(name) {
    setView(name)
    if (name === 'Posts') setRefresh((count) => count + 1)
  }

  async function addPost(event) {
    event.preventDefault()
    const form = event.currentTarget

    if (!body.trim() && !file) {
      setMessage('Write a tip or choose a file.')
      return
    }
    if (file && file.size > MAX_SIZE) {
      setMessage('File must be under 10 MB.')
      return
    }

    setBusy(true)
    setMessage('')
    let filePath = null

    if (file) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      filePath = `${room.id}/${userId}/${Date.now()}-${safeName}`
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file)

      if (error) {
        setMessage(error.message)
        setBusy(false)
        return
      }
    }

    const { error } = await supabase.from('classroom_posts').insert({
      classroom_id: room.id,
      body: body.trim(),
      file_path: filePath,
      file_name: file ? file.name : null,
    })

    if (error) {
      if (filePath) await supabase.storage.from(BUCKET).remove([filePath])
      setMessage(error.message)
    } else {
      setBody('')
      setFile(null)
      form.reset()
      setRefresh((count) => count + 1)
    }
    setBusy(false)
  }

  async function downloadFile(post) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(post.file_path, 60, { download: post.file_name })

    if (error) {
      setMessage(error.message)
      return
    }
    window.location.assign(data.signedUrl)
  }

  async function deletePost(post) {
    if (!window.confirm('Delete this post?')) return

    if (post.file_path) {
      const { error } = await supabase.storage
        .from(BUCKET)
        .remove([post.file_path])
      if (error) {
        setMessage(error.message)
        return
      }
    }

    const { error } = await supabase
      .from('classroom_posts')
      .delete()
      .eq('id', post.id)

    if (error) {
      setMessage(error.message)
      return
    }
    setRefresh((count) => count + 1)
  }

  return (
    <div className="mt-6">
      <div className="flex justify-between text-sm">
        <button onClick={onBack} className="text-slate-400 cursor-pointer">
          ← All classrooms
        </button>
        <button
          onClick={() => setRefresh((count) => count + 1)}
          className="text-slate-400 cursor-pointer"
        >
          Refresh
        </button>
      </div>

      <h2 className="font-bold text-xl mt-3">{room.name}</h2>
      <p className="text-slate-400">{room.topic}</p>
      <p className="text-sm mt-1">
        Join code: <span className="font-mono font-bold">{room.join_code}</span>
      </p>

      <div className="flex gap-2 mt-4">
        {['Posts', 'Chat'].map((name) => (
          <button
            key={name}
            onClick={() => changeView(name)}
            className={`px-5 py-1 rounded-full text-sm cursor-pointer ${
              view === name ? 'bg-violet-600' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {view === 'Chat' && <ClassroomChat roomId={room.id} userId={userId} />}

      <div className={view === 'Posts' ? '' : 'hidden'}>
        <form onSubmit={addPost} className="mt-4 space-y-2">
          <textarea
            placeholder="Share a study tip..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            rows={3}
            className="w-full px-4 py-2 rounded-lg bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500"
          />
          <input
            type="file"
            onChange={(e) => setFile(e.target.files[0] || null)}
            className="block w-full text-sm text-slate-400"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Posting...' : 'Post'}
          </button>
        </form>

        {message && <p className="mt-2 text-amber-400">{message}</p>}

        <ul className="mt-6 space-y-3">
          {posts.map((post) => (
            <li key={post.id} className="bg-slate-800 rounded-xl p-4">
              <div className="flex justify-between text-sm text-slate-400">
                <span>
                  {post.author} ·{' '}
                  {new Date(post.created_at).toLocaleDateString('en-IN')}
                </span>
                {post.user_id === userId && (
                  <button
                    onClick={() => deletePost(post)}
                    className="text-red-400 cursor-pointer"
                  >
                    Delete
                  </button>
                )}
              </div>
              {post.body && (
                <p className="mt-2 whitespace-pre-wrap break-words">
                  {post.body}
                </p>
              )}
              {post.file_path && (
                <button
                  onClick={() => downloadFile(post)}
                  className="mt-2 underline break-all text-left cursor-pointer"
                >
                  Download {post.file_name}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default ClassroomView