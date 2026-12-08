const KEY = 'cursor'

export const DEFAULT_CURSOR = { color: '#ffffff', size: 28 }

export const CURSOR_COLORS = [
  { name: 'White', value: '#ffffff' },
  { name: 'Pink', value: '#ffb3c7' },
  { name: 'Orange', value: '#f4a259' },
  { name: 'Sky', value: '#8cc4f5' },
  { name: 'Mint', value: '#9be3c0' },
  { name: 'Black', value: '#2b2b33' },
]

function isDark(hex) {
  const value = parseInt(hex.slice(1), 16)
  const r = (value >> 16) & 255
  const g = (value >> 8) & 255
  const b = value & 255
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.35
}

export function pawSvg(color, size, pad = color) {
  const outline = isDark(color) ? '#ffffff' : '#3a2f2a'

  return (
    `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 32 32'>` +
    `<g transform='rotate(-18 16 16)' fill='${color}' stroke='${outline}' stroke-width='1.5' stroke-linejoin='round'>` +
    `<path fill='${pad}' d='M16 15 C11 15 8.5 19 8.5 22.5 C8.5 26 11.5 27.5 16 25.5 C20.5 27.5 23.5 26 23.5 22.5 C23.5 19 21 15 16 15 Z'/>` +
    `<ellipse cx='7' cy='14' rx='2.8' ry='3.7' transform='rotate(-20 7 14)'/>` +
    `<ellipse cx='12.5' cy='8.5' rx='2.9' ry='3.9'/>` +
    `<ellipse cx='19.5' cy='8.5' rx='2.9' ry='3.9'/>` +
    `<ellipse cx='25' cy='14' rx='2.8' ry='3.7' transform='rotate(20 25 14)'/>` +
    `</g></svg>`
  )
}

export function pawDataUrl(color, size) {
  return `data:image/svg+xml,${encodeURIComponent(pawSvg(color, size))}`
}

function cursorValue(color, size, pad, fallback) {
  const x = Math.round((11 * size) / 28)
  const y = Math.round((6 * size) / 28)
  const url = `data:image/svg+xml,${encodeURIComponent(pawSvg(color, size, pad))}`

  return `url("${url}") ${x} ${y}, ${fallback}`
}

export function applyCursor({ color, size }) {
  const root = document.documentElement.style
  const pad = color.toLowerCase() === '#ffffff' ? '#ffc2d1' : '#ffffff'

  root.setProperty('--paw', cursorValue(color, size, color, 'auto'))
  root.setProperty('--paw-click', cursorValue(color, size, pad, 'pointer'))
}

export function getSavedCursor() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (!saved) return DEFAULT_CURSOR

    const size = Number(saved.size)

    return {
      color: /^#[0-9a-f]{6}$/i.test(saved.color)
        ? saved.color
        : DEFAULT_CURSOR.color,
      size: Number.isFinite(size)
        ? Math.min(40, Math.max(20, Math.round(size)))
        : DEFAULT_CURSOR.size,
    }
  } catch {
    return DEFAULT_CURSOR
  }
}

export function saveCursor(cursor) {
  localStorage.setItem(KEY, JSON.stringify(cursor))
}

// Runs once at startup so the saved cursor shows right away
if (typeof document !== 'undefined') applyCursor(getSavedCursor())