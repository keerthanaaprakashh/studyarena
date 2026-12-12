import { useEffect, useRef, useState } from 'react'

const STATE_EVERY = 5000
// Hidden tabs run timers slowly, so wait a while before deciding the extension is gone
const CONNECTED_FOR = 150000

// Talks to the StudyArena Tab Guard extension through the page
export function useExtension({ focusing, sites, onWake, onAway }) {
  const [connected, setConnected] = useState(false)
  const seen = useRef(0)
  const latest = useRef({ focusing, onWake, onAway })

  useEffect(() => {
    latest.current = { focusing, onWake, onAway }
  })

  useEffect(() => {
    function post() {
      window.postMessage(
        {
          source: 'studyarena-app',
          type: 'state',
          focusing,
          study: sites.study,
          fun: sites.fun,
          unlisted: sites.unlisted,
        },
        window.location.origin,
      )
    }

    post()
    const id = setInterval(post, STATE_EVERY)
    return () => clearInterval(id)
  }, [focusing, sites])

  useEffect(() => {
    function onMessage(event) {
      if (event.source !== window || event.origin !== window.location.origin) return

      const data = event.data
      if (!data || data.source !== 'studyarena-ext') return

      if (data.type === 'connected') {
        seen.current = Date.now()
        setConnected(true)
      } else if (data.type === 'wake') {
        if (!latest.current.focusing) return
        latest.current.onWake(
          data.reason === 'blocked' ? 'blocked' : 'unlisted',
          String(data.host || 'that site').slice(0, 60),
        )
      } else if (data.type === 'away') {
        latest.current.onAway(data.away === true)
      }
    }

    window.addEventListener('message', onMessage)
    const id = setInterval(() => {
      setConnected(Date.now() - seen.current < CONNECTED_FOR)
    }, 3000)

    return () => {
      window.removeEventListener('message', onMessage)
      clearInterval(id)
    }
  }, [])

  return { connected }
}