// Makes the white background around a picture transparent.
// Only white that is connected to the picture's edge is removed, so white
// parts inside the cat (chest, paws, eye shine) stay.
const BACKGROUND = 235 // darkest colour channel at or above this counts as white
const SOLID = 170 // below this a pixel is fully kept

export function clearBackground(data, width, height) {
  const gone = new Uint8Array(width * height)
  const stack = []

  function isWhite(i) {
    const p = i * 4
    return (
      data[p + 3] < 16 ||
      Math.min(data[p], data[p + 1], data[p + 2]) >= BACKGROUND
    )
  }

  function push(i) {
    if (!gone[i] && isWhite(i)) {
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

  for (let i = 0; i < gone.length; i++) {
    if (gone[i]) data[i * 4 + 3] = 0
  }

  // Soften the pale edge pixels so no white outline is left behind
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

      // Remove the white that was blended into this pixel
      if (keep > 0.05) {
        for (let c = 0; c < 3; c++) {
          const original = (data[p + c] - (1 - keep) * 255) / keep
          data[p + c] = Math.min(255, Math.max(0, Math.round(original)))
        }
      }
      data[p + 3] = Math.round(data[p + 3] * keep)
      if (data[p + 3] === 0) gone[i] = 1
    }
  }
}