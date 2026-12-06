// Generated focus sounds (no audio files needed)
let audio = null
let current = null

const SCALE = { rain: 0.5, waves: 1.3, brown: 1.6 }

function getContext() {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)()
  if (audio.state === 'suspended') audio.resume()
  return audio
}

// Call from a click handler so browsers allow sound to play later
export function unlockAmbient() {
  try {
    getContext()
  } catch {
    // Sound is optional
  }
}

function makeNoise(context) {
  const length = context.sampleRate * 4
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const data = buffer.getChannelData(0)

  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  return buffer
}

function filter(context, type, frequency, q = 0.7) {
  const node = context.createBiquadFilter()
  node.type = type
  node.frequency.value = frequency
  node.Q.value = q
  return node
}

export function startAmbient(kind, volume) {
  stopAmbient()

  try {
    const context = getContext()
    const level = volume * SCALE[kind]

    const source = context.createBufferSource()
    source.buffer = makeNoise(context)
    source.loop = true

    const master = context.createGain()
    master.gain.value = 0

    const nodes = [source, master]
    let tail = source
    let depth = null

    function chain(node) {
      tail.connect(node)
      tail = node
      nodes.push(node)
    }

    if (kind === 'rain') {
      chain(filter(context, 'highpass', 700))
      chain(filter(context, 'lowpass', 6500))
    } else if (kind === 'brown') {
      chain(filter(context, 'lowpass', 260))
    } else {
      chain(filter(context, 'lowpass', 800))

      // Slow swell like waves rolling in
      const lfo = context.createOscillator()
      lfo.frequency.value = 0.12
      depth = context.createGain()
      depth.gain.value = level * 0.6
      lfo.connect(depth)
      depth.connect(master.gain)
      lfo.start()
      nodes.push(lfo, depth)
    }

    tail.connect(master)
    master.connect(context.destination)
    source.start()
    master.gain.setTargetAtTime(level, context.currentTime, 0.5)

    current = { kind, context, master, depth, nodes }
  } catch {
    // Sound is optional
  }
}

export function setAmbientVolume(volume) {
  if (!current) return

  const level = volume * SCALE[current.kind]
  current.master.gain.setTargetAtTime(level, current.context.currentTime, 0.1)
  if (current.depth) current.depth.gain.value = level * 0.6
}

export function stopAmbient() {
  if (!current) return

  const { context, master, depth, nodes } = current
  current = null

  try {
    if (depth) depth.disconnect()
    master.gain.setTargetAtTime(0, context.currentTime, 0.15)

    setTimeout(() => {
      for (const node of nodes) {
        try {
          if (node.stop) node.stop()
        } catch {
          // Already stopped
        }
        node.disconnect()
      }
    }, 700)
  } catch {
    // Sound is optional
  }
}