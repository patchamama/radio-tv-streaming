export const ARD = 'https://api.ardmediathek.de/page-gateway/'

const secure = (value: unknown) => (typeof value === 'string' && value.startsWith('https://') ? value : undefined)

/** The description and the video of one programme of the ARD media library. */
export async function programDetail(url: string): Promise<{ description?: string; video?: string }> {
  if (!url.startsWith(ARD)) throw new Error('Unknown address')
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const page = (await response.json()) as { widgets?: { synopsis?: string; mediaCollection?: { embedded?: { streams?: { media?: { url?: string; mimeType?: string }[] }[] } } }[] }
  const widget = page.widgets?.[0]
  const media = widget?.mediaCollection?.embedded?.streams?.[0]?.media ?? []
  // A plain file plays everywhere; the adaptive list is the fallback.
  const video = media.find((m) => m.mimeType === 'video/mp4') ?? media[0]
  return { description: widget?.synopsis, video: secure(video?.url) }
}
