import { ACCESSORIES, CAT_COLORS } from '../components/Cat'

// Level needed to use each fur colour and accessory
export const COLOR_LEVELS = {
  '#f4a259': 1,
  '#b8c0cc': 2,
  '#f3e2c7': 3,
  '#4a4a55': 4,
}

export const ACCESSORY_LEVELS = {
  None: 1,
  Bow: 2,
  Glasses: 3,
  'Party hat': 5,
}

// Names of everything that unlocks exactly at this level
export function unlocksAtLevel(level) {
  const names = []

  for (const color of CAT_COLORS) {
    if (COLOR_LEVELS[color.value] === level) names.push(`${color.name} fur`)
  }
  for (const accessory of ACCESSORIES) {
    if (ACCESSORY_LEVELS[accessory] === level) names.push(accessory)
  }

  return names
}