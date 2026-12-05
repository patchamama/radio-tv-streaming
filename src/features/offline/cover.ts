import { dataUrl, fetchJson } from '../../shared/catalog/useCatalog'
import type { Track } from '../../shared/types'

const SIDE = 720

async function picture(url: string) {
  try {
    const res = await fetch(url, { referrerPolicy: 'no-referrer' })
    return res.ok ? await createImageBitmap(await res.blob()) : null
  } catch {
    return null
  }
}

/** The largest picture of the channel that this browser is allowed to read. */
async function best(track: Track) {
  // Pictures collected when the site is published, also from channels that do not let other pages read them.
  const covers = await fetchJson<Record<string, string>>(dataUrl('covers.json')).catch((): Record<string, string> => ({}))
  const kept = covers[track.channel ?? track.id]
  const found = await Promise.all([track.logo, kept && dataUrl(`covers/${kept}`)].filter((u): u is string => !!u).map(picture))
  return found.reduce<ImageBitmap | null>((a, b) => (b && (!a || b.width * b.height > a.width * a.height) ? b : a), null)
}

/** The picture of the video: the channel's own, with its name; only the name where there is none. */
export async function drawCover(track: Track) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIDE
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#1e1b4b'
  ctx.fillRect(0, 0, SIDE, SIDE)
  const image = await best(track)
  if (image) {
    // A small icon is not blown up until it blurs.
    const scale = Math.min(520 / image.width, 520 / image.height, 4)
    const w = image.width * scale
    const h = image.height * scale
    ctx.fillStyle = '#ffffff'
    ctx.fillRect((SIDE - w) / 2 - 16, (SIDE - 140 - h) / 2 + 20 - 16, w + 32, h + 32)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, (SIDE - w) / 2, (SIDE - 140 - h) / 2 + 20, w, h)
  }
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.font = `bold ${image ? 36 : 56}px system-ui, sans-serif`
  ctx.fillText(track.title, SIDE / 2, image ? SIDE - 60 : SIDE / 2, SIDE - 60)
  return canvas
}
