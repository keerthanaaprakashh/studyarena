import { useState } from 'react'
import { ACCESSORIES, CAT_COLORS } from '../components/Cat'

export const DEFAULT_CAT = { name: 'Mochi', color: '#f4a259', accessory: 'None' }
export const TAB_OPTIONS = ['Classrooms', 'Rooms', 'Friends', 'Settings']

const DEFAULT_RULES = {
  leaveEnabled: true,
  grace: 10,
  allowedTabs: ['Classrooms', 'Rooms', 'Settings'],
}

function getSavedCat() {
  try {
    const saved = JSON.parse(localStorage.getItem('cat') || 'null')
    if (!saved) return DEFAULT_CAT

    return {
      name: String(saved.name || DEFAULT_CAT.name).slice(0, 15),
      color: CAT_COLORS.some((c) => c.value === saved.color)
        ? saved.color
        : DEFAULT_CAT.color,
      accessory: ACCESSORIES.includes(saved.accessory)
        ? saved.accessory
        : DEFAULT_CAT.accessory,
    }
  } catch {
    return DEFAULT_CAT
  }
}

function getSavedRules() {
  try {
    const saved = JSON.parse(localStorage.getItem('focusRules') || 'null')
    if (!saved) return DEFAULT_RULES

    const grace = Number(saved.grace)

    return {
      leaveEnabled: saved.leaveEnabled !== false,
      grace: Number.isFinite(grace)
        ? Math.min(300, Math.max(0, Math.round(grace)))
        : DEFAULT_RULES.grace,
      allowedTabs: Array.isArray(saved.allowedTabs)
        ? saved.allowedTabs.filter((name) => TAB_OPTIONS.includes(name))
        : DEFAULT_RULES.allowedTabs,
    }
  } catch {
    return DEFAULT_RULES
  }
}

export function usePrefs() {
  const [cat, setCat] = useState(getSavedCat)
  const [rules, setRules] = useState(getSavedRules)
  const [muted, setMuted] = useState(
    () => localStorage.getItem('catMuted') === '1',
  )

  function updateCat(patch) {
    const next = { ...cat, ...patch }
    setCat(next)
    localStorage.setItem('cat', JSON.stringify(next))
  }

  function updateRules(patch) {
    const next = { ...rules, ...patch }
    setRules(next)
    localStorage.setItem('focusRules', JSON.stringify(next))
  }

  function toggleAllowedTab(name) {
    const allowed = rules.allowedTabs.includes(name)
      ? rules.allowedTabs.filter((tab) => tab !== name)
      : [...rules.allowedTabs, name]
    updateRules({ allowedTabs: allowed })
  }

  function toggleMuted() {
    const next = !muted
    setMuted(next)
    localStorage.setItem('catMuted', next ? '1' : '0')
  }

  return {
    cat,
    updateCat,
    rules,
    updateRules,
    toggleAllowedTab,
    muted,
    toggleMuted,
  }
}