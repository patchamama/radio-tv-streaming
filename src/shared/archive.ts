import { fetchJson } from './catalog/useCatalog'

export interface ArchiveDoc {
  identifier: string
  title: string
  creator?: string | string[]
  date?: string
  downloads?: number
  mediatype?: string
}

export async function archiveSearch(query: string, rows = 30, page = 1): Promise<ArchiveDoc[]> {
  const params = new URLSearchParams({ q: query, rows: String(rows), page: String(page), output: 'json' })
  for (const f of ['identifier', 'title', 'creator', 'date', 'downloads', 'mediatype']) params.append('fl[]', f)
  params.append('sort[]', 'downloads desc')
  const data = await fetchJson<{ response: { docs: ArchiveDoc[] } }>(`https://archive.org/advancedsearch.php?${params}`)
  return data.response.docs
}

export interface ArchiveFile {
  title: string
  url: string
  video: boolean
}

export async function archiveFiles(id: string): Promise<ArchiveFile[]> {
  const data = await fetchJson<{ files?: { name: string; title?: string; format?: string }[] }>(
    `https://archive.org/metadata/${encodeURIComponent(id)}`,
  )
  const files = data.files ?? []
  const pick = (re: RegExp) => files.filter((f) => re.test(f.format ?? ''))
  const audio = pick(/VBR MP3|128Kbps MP3/i)
  const chosen = audio.length ? audio : pick(/MP3/i).length ? pick(/MP3/i) : pick(/MPEG4|h\.264/i)
  return chosen.map((f) => ({
    title: f.title ?? f.name,
    url: `https://archive.org/download/${encodeURIComponent(id)}/${f.name.split('/').map(encodeURIComponent).join('/')}`,
    video: /\.mp4$/i.test(f.name),
  }))
}
