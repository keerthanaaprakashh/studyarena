import { useState } from 'react'
import { ACCESSORIES, CAT_COLORS } from '../components/Cat'

export const DEFAULT_CAT = { name: 'Mochi', color: '#f4a259', accessory: 'None' }
export const TAB_OPTIONS = ['Classrooms', 'Rooms', 'Friends', 'Settings']

const DEFAULT_RULES = {
  leaveEnabled: true,
  grace: 10,
  allowedTabs: ['Classrooms', 'Rooms', 'Settings'],
}

const DEFAULT_SITES = { study: [], fun: [], unlisted: 'wake' }
const MAX_SITES = 50

// Turns "https://www.YouTube.com/" into "youtube.com". Returns '' if it is not a site.
export function cleanSite(input) {
  const value = String(input)
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/^www\./, '')
    .split('#')[0]
    .replace(/\/+$/, '')

  return /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?]\S*)?$/.test(value)
    ? value.slice(0, 120)
    : ''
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

function getSavedSites() {
  try {
    const saved = JSON.parse(localStorage.getItem('siteRules') || 'null')
    if (!saved) return DEFAULT_SITES

    const list = (value) =>
      Array.isArray(value)
        ? [...new Set(value.map(cleanSite).filter(Boolean))].slice(0, MAX_SITES)
        : []

    return {
      study: list(saved.study),
      fun: list(saved.fun),
      unlisted: saved.unlisted === 'ignore' ? 'ignore' : 'wake',
    }
  } catch {
    return DEFAULT_SITES
  }
}

export function usePrefs() {
  const [cat, setCat] = useState(getSavedCat)
  const [rules, setRules] = useState(getSavedRules)
  const [sites, setSites] = useState(getSavedSites)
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

  function updateSites(next) {
    setSites(next)
    localStorage.setItem('siteRules', JSON.stringify(next))
  }

  // Returns a message if the site could not be added, or '' on success
  function addSite(kind, raw) {
    const site = cleanSite(raw)
    if (!site) return 'Enter a site like youtube.com or a full link.'
    if (sites[kind].includes(site)) return 'That site is already in this list.'
    if (sites[kind].length >= MAX_SITES) return `Lists hold up to ${MAX_SITES} sites.`

    const other = kind === 'study' ? 'fun' : 'study'
    updateSites({
      ...sites,
      [kind]: [...sites[kind], site],
      [other]: sites[other].filter((item) => item !== site),
    })
    return ''
  }

  function removeSite(kind, site) {
    updateSites({ ...sites, [kind]: sites[kind].filter((item) => item !== site) })
  }

  function setUnlisted(value) {
    updateSites({ ...sites, unlisted: value === 'ignore' ? 'ignore' : 'wake' })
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
    sites,
    addSite,
    removeSite,
    setUnlisted,
    muted,
    toggleMuted,
  }
}