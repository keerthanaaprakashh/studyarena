// Runs inside the StudyArena page. Passes messages between the page and the extension.

window.addEventListener('message', (event) => {
  if (event.source !== window || event.origin !== window.location.origin) return

  const data = event.data
  if (!data || data.source !== 'studyarena-app' || data.type !== 'state') return

  try {
    chrome.runtime.sendMessage(
      {
        type: 'state',
        focusing: data.focusing === true,
        study: data.study,
        fun: data.fun,
        unlisted: data.unlisted,
      },
      () => {
        if (chrome.runtime.lastError) return
        window.postMessage(
          { source: 'studyarena-ext', type: 'connected' },
          window.location.origin,
        )
      },
    )
  } catch {
    // The extension was reloaded. Refresh the page to reconnect.
  }
})

chrome.runtime.onMessage.addListener((message) => {
  if (!message || (message.type !== 'wake' && message.type !== 'away')) return

  window.postMessage(
    {
      source: 'studyarena-ext',
      type: message.type,
      reason: message.reason,
      host: message.host,
      away: message.away,
    },
    window.location.origin,
  )
})