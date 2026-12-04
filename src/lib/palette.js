const PALETTES = {
  '#f4a259': 'ginger',
  '#b8c0cc': 'grey',
  '#f3e2c7': 'cream',
  '#4a4a55': 'midnight',
}

export function applyPalette(color) {
  document.documentElement.dataset.palette = PALETTES[color] || 'ginger'
}

function applySavedPalette() {
  try {
    const saved = JSON.parse(localStorage.getItem('cat') || 'null')
    applyPalette(saved?.color)
  } catch {
    applyPalette('#f4a259')
  }
}

// Runs once at startup so the right colours show before the first paint
applySavedPalette()