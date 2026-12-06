import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Tracks which users are online (by user id) using Realtime Presence
export function useOnline(userId) {
  const [online, setOnline] = useState(() => new Set())

  useEffect(() => {
    if (!userId) return

    const channel = supabase.channel('room:online', {
      config: { private: true, presence: { key: userId } },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        setOnline(new Set(Object.keys(channel.presenceState())))
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ at: Date.now() })
        }
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])

  return online
}