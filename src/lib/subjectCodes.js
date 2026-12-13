const KEY = 'subjectCodes'
const FALLBACK = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function cleanCode(value) {
  return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-1)
}

export function loadCodes() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (!saved || typeof saved !== 'object') return {}

    const codes = {}
    for (const [subject, code] of Object.entries(saved)) {
      if (typeof code === 'string' && cleanCode(code) === code && code) {
        codes[subject] = code
      }
    }
    return codes
  } catch {
    return {}
  }
}

export function saveCodes(codes) {
  localStorage.setItem(KEY, JSON.stringify(codes))
}

// Every subject gets one character. Saved codes win. The rest get the first
// free letter of their own name, then any free letter.
export function assignCodes(subjects, saved) {
  const result = {}
  const taken = new Set()

  for (const subject of subjects) {
    const code = saved[subject]
    if (code && !taken.has(code)) {
      result[subject] = code
      taken.add(code)
    }
  }

  for (const subject of subjects) {
    if (result[subject]) continue

    const own = subject.toUpperCase().replace(/[^A-Z0-9]/g, '')
    const code = [...own, ...FALLBACK].find((char) => !taken.has(char)) || '?'
    result[subject] = code
    taken.add(code)
  }

  return result
}