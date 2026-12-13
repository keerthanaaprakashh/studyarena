import { useEffect, useState } from 'react'
import { clearBackground } from '../lib/clearBackground'

const MAX_SIZE = 192
let cached = null

// Loads /logo.png once and removes its white background
function loadLogo() {
  if (!cached) {
    cached = new Promise((resolve) => {
      const image = new Image()

      image.onload = () => {
        try {
          const scale = Math.min(
            1,
            MAX_SIZE / Math.max(image.naturalWidth, image.naturalHeight),
          )
          const width = Math.max(1, Math.round(image.naturalWidth * scale))
          const height = Math.max(1, Math.round(image.naturalHeight * scale))

          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height

          const context = canvas.getContext('2d', { willReadFrequently: true })
          context.drawImage(image, 0, 0, width, height)

          const pixels = context.getImageData(0, 0, width, height)
          clearBackground(pixels.data, width, height)
          context.putImageData(pixels, 0, 0)

          resolve(canvas.toDataURL('image/png'))
        } catch {
          resolve('/logo.png')
        }
      }

      image.onerror = () => resolve('/logo.png')
      image.src = '/logo.png'
    })
  }
  return cached
}

function Logo({ className }) {
  const [src, setSrc] = useState(null)

  useEffect(() => {
    let ignore = false

    loadLogo().then((url) => {
      if (!ignore) setSrc(url)
    })

    return () => {
      ignore = true
    }
  }, [])

  return src ? (
    <img src={src} alt="" className={className} />
  ) : (
    <span className={`inline-block ${className}`} />
  )
}

export default Logo