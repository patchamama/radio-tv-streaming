import { useSecrets } from './secrets'

export interface Gif { url: string; page: string; title: string }

/** The key of Giphy kept in the vault; nothing while the vault is locked or has none. */
export const giphyKey = () => useSecrets.getState().accounts?.find((a) => a.platform === 'giphy')?.fields.key?.trim() || ''

const found = new Map<string, Gif | null>()

/**
 * A GIF for a word, looked for in English when there is an English word for it (Giphy finds most there).
 * Asked once per word: what is found, or that nothing was, is kept for the session.
 */
export async function findGif(word: string, key: string, signal?: AbortSignal): Promise<Gif | null> {
  const query = word.trim()
  if (!query || !key) return null
  const kept = found.get(query.toLowerCase())
  if (kept !== undefined) return kept
  const params = new URLSearchParams({ api_key: key, q: query, limit: '1', rating: 'g', bundle: 'messaging_non_clips' })
  const res = await fetch(`https://api.giphy.com/v1/gifs/search?${params}`, { signal })
  if (!res.ok) throw new Error(`Giphy HTTP ${res.status}`)
  const first = ((await res.json()) as { data?: { title?: string; url?: string; images?: { fixed_height?: { url?: string } } }[] }).data?.[0]
  const url = first?.images?.fixed_height?.url
  const gif = url && /^https:\/\//.test(url) ? { url, page: first.url ?? 'https://giphy.com', title: first.title ?? query } : null
  found.set(query.toLowerCase(), gif)
  return gif
}

/** The word to look for: its English meaning when the word is not English already. */
export function gifQuery(entry: { word: string; lang: string; into: string; translation?: string; english?: string; details?: { english?: string } }): string {
  if (entry.lang === 'en') return entry.word
  if (entry.into === 'en' && entry.translation) return entry.translation
  return entry.english || entry.details?.english || entry.translation || entry.word
}
