// Watches your active tab while StudyArena says a focus session is running.

const APP_HOSTS = ['studyarena-pi.vercel.app', 'localhost', '127.0.0.1']

function cleanList(list) {
  if (!Array.isArray(list)) return []

  return list
    .filter((item) => typeof item === 'string')
    .map((item) => item.toLowerCase().slice(0, 120))
    .slice(0, 100)
}

function matches(target, entry) {
  const host = target.split(/[/?]/)[0]

  if (!entry.includes('/') && !entry.includes('?')) {
    return host === entry || host.endsWith(`.${entry}`)
  }
  return target.startsWith(entry)
}

// Length of the longest matching entry, or 0 when nothing matches
function bestMatch(target, list) {
  let best = 0

  for (const entry of list) {
    if (entry && matches(target, entry)) best = Math.max(best, entry.length)
  }
  return best
}

// Returns 'blocked', 'unlisted' or null (null means the cat can keep sleeping)
function judge(rawUrl, state) {
  let url
  try {
    url = new URL(rawUrl)
  } catch {
    return null
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  if (APP_HOSTS.includes(url.hostname)) return null

  const target =
    url.hostname.replace(/^www\./, '').toLowerCase() + url.pathname + url.search
  const study = bestMatch(target, state.study)
  const fun = bestMatch(target, state.fun)

  if (study === 0 && fun === 0) {
    return state.unlisted === 'ignore' ? null : 'unlisted'
  }
  return fun > study ? 'blocked' : null
}

async function getState() {
  const state = await chrome.storage.local.get([
    'focusing',
    'study',
    'fun',
    'unlisted',
    'appTab',
  ])
  return state.focusing ? state : null
}

async function tellApp(tabId, message) {
  if (typeof tabId !== 'number') return

  try {
    await chrome.tabs.sendMessage(tabId, message)
  } catch {
    // The StudyArena tab was closed
  }
}

async function check() {
  const state = await getState()
  if (!state) return

  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true })
  const url = tab && (tab.url || tab.pendingUrl)
  if (!url) return

  const reason = judge(url, {
    study: state.study || [],
    fun: state.fun || [],
    unlisted: state.unlisted,
  })
  if (!reason) return

  await chrome.storage.local.set({ focusing: false })
  tellApp(state.appTab, { type: 'wake', reason, host: new URL(url).hostname })
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || !sender.tab) return
  if (!message || message.type !== 'state') return

  chrome.storage.local.set({
    focusing: message.focusing === true,
    study: cleanList(message.study),
    fun: cleanList(message.fun),
    unlisted: message.unlisted === 'ignore' ? 'ignore' : 'wake',
    appTab: sender.tab.id,
  })
  sendResponse({ ok: true })
})

chrome.tabs.onActivated.addListener(() => {
  check()
})

chrome.tabs.onUpdated.addListener(async (tabId, change, tab) => {
  const { appTab } = await chrome.storage.local.get('appTab')

  // The StudyArena tab went somewhere else, so there is no session to guard
  if (tabId === appTab && change.url) {
    try {
      if (!APP_HOSTS.includes(new URL(change.url).hostname)) {
        await chrome.storage.local.set({ focusing: false })
      }
    } catch {
      // Ignore odd URLs
    }
    return
  }

  if (tab.active && (change.url || change.status === 'complete')) check()
})

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const { appTab } = await chrome.storage.local.get('appTab')
  if (tabId === appTab) await chrome.storage.local.set({ focusing: false })
})

// Leaving Chrome completely (another app in front) counts as away
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  const state = await getState()
  if (!state) return

  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    tellApp(state.appTab, { type: 'away', away: true })
  } else {
    tellApp(state.appTab, { type: 'away', away: false })
    check()
  }
})