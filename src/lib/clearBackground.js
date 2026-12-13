// Makes the light background around a picture transparent. This works for plain
// white and also for a "fake transparency" checkerboard of white and grey squares.
// Only background that is connected to the picture's edge is removed, so white
// parts inside the cat (paws, eye shine) stay.
const BACKGROUND = 195 // darkest colour channel at or above this can be background
const MAX_TINT = 12 // background is grey or white, so its colour channels are close
const SOLID = 110 // edge pixels darker than this are fully kept

export function clearBackground(data, width, height) {
  const gone = new Uint8Array(width * height)
  const stack = []

  function isBackground(i) {
    const p = i * 4
    if (data[p + 3] < 16) return true

    const lightest = Math.min(data[p], data[p + 1], data[p + 2])
    const darkest = Math.max(data[p], data[p + 1], data[p + 2])
    return lightest >= BACKGROUND && darkest - lightest <= MAX_TINT
  }

  function push(i) {
    if (!gone[i] && isBackground(i)) {
      gone[i] = 1
      stack.push(i)
    }
  }

  for (let x = 0; x < width; x++) {
    push(x)
    push((height - 1) * width + x)
  }
  for (let y = 0; y < height; y++) {
    push(y * width)
    push(y * width + width - 1)
  }

  while (stack.length) {
    const i = stack.pop()
    const x = i % width
    const y = (i - x) / width

    if (x > 0) push(i - 1)
    if (x < width - 1) push(i + 1)
    if (y > 0) push(i - width)
    if (y < height - 1) push(i + width)
  }

  // Remember each removed pixel's colour: edge pixels are a blend with it
  const colour = new Uint8ClampedArray(data)

  for (let i = 0; i < gone.length; i++) {
    if (gone[i]) data[i * 4 + 3] = 0
  }

  // Soften the pale edge pixels so no light outline is left behind
  for (let round = 0; round < 2; round++) {
    const edge = []

    for (let i = 0; i < gone.length; i++) {
      if (gone[i]) continue

      const x = i % width
      const y = (i - x) / width
      const touches =
        (x > 0 && gone[i - 1]) ||
        (x < width - 1 && gone[i + 1]) ||
        (y > 0 && gone[i - width]) ||
        (y < height - 1 && gone[i + width])

      if (touches) edge.push(i)
    }

    for (const i of edge) {
      const p = i * 4
      const lightest = Math.min(data[p], data[p + 1], data[p + 2])
      if (lightest <= SOLID) continue

      const keep = Math.min(
        1,
        Math.max(0, (BACKGROUND - lightest) / (BACKGROUND - SOLID)),
      )

      // Average colour of the removed pixels next to this one
      const x = i % width
      const y = (i - x) / width
      const near = [
        x > 0 && i - 1,
        x < width - 1 && i + 1,
        y > 0 && i - width,
        y < height - 1 && i + width,
      ].filter((n) => n !== false && gone[n])
      const back = [0, 1, 2].map((c) =>
        near.length
          ? near.reduce((sum, n) => sum + colour[n * 4 + c], 0) / near.length
          : 255,
      )

      // Take the background colour back out of this pixel
      if (keep > 0.05) {
        for (let c = 0; c < 3; c++) {
          const original = (data[p + c] - (1 - keep) * back[c]) / keep
          data[p + c] = Math.min(255, Math.max(0, Math.round(original)))
        }
      }
      data[p + 3] = Math.round(data[p + 3] * keep)
      if (data[p + 3] === 0) gone[i] = 1
    }
  }
}