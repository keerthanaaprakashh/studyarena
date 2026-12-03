let audioContext

export function playMeow() {
  try {
    audioContext =
      audioContext || new (window.AudioContext || window.webkitAudioContext)()
    if (audioContext.state === 'suspended') audioContext.resume()

    const now = audioContext.currentTime

    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.55

      const osc = audioContext.createOscillator()
      const filter = audioContext.createBiquadFilter()
      const gain = audioContext.createGain()

      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(500, start)
      osc.frequency.linearRampToValueAtTime(900, start + 0.12)
      osc.frequency.linearRampToValueAtTime(450, start + 0.42)

      filter.type = 'bandpass'
      filter.Q.value = 3
      filter.frequency.setValueAtTime(1200, start)
      filter.frequency.linearRampToValueAtTime(1800, start + 0.15)
      filter.frequency.linearRampToValueAtTime(900, start + 0.42)

      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.35, start + 0.06)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(audioContext.destination)

      osc.start(start)
      osc.stop(start + 0.5)
    }
  } catch {
    // Sound is optional, so ignore browsers that block it
  }
}