import jsQR from 'jsqr'

/** The text of the QR code seen in a picture or a video frame, if there is one. */
export function readQr(image: CanvasImageSource, width: number, height: number): string | null {
  const scale = Math.min(1, 1024 / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context || !canvas.width || !canvas.height) return null
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
  return jsQR(data, canvas.width, canvas.height)?.data || null
}
