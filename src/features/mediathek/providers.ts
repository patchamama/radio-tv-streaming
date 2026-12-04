import { formatTime } from '../../shared/format'
import type { Library } from '../../shared/types'

export interface Program {
  id: string
  title: string
  subtitle?: string
  description?: string
  cover?: string
  date?: string
  duration?: string
  link: string
  /** Where the description and the video of this programme are asked for. */
  detail?: string
  /** A player of the publisher that can be shown inside the app. */
  embed?: string
  /** The video, where the list already says it. */
  video?: string
}

export interface Section {
  id: string
  title: string
  load: () => Promise<Program[]>
  /** Entries, when known before opening the section. */
  count?: number
}

const ARD = 'https://api.ardmediathek.de/page-gateway/'
const ARTE_PAGES = [['DOR', 'Dokus'], ['HOME', 'Highlights'], ['SCI', 'Wissenschaft'], ['HIS', 'Geschichte'], ['DEC', 'Entdeckung'], ['ACT', 'Gesellschaft']]
const RTVE_PROGRAMS = [['1631', 'Informe Semanal'], ['1688', 'Paraísos cercanos'], ['1573', 'Cuéntame cómo pasó']]

async function json<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return (await response.json()) as T
}

const secure = (value: unknown) => (typeof value === 'string' && value.startsWith('https://') ? value : undefined)
const plain = (html: string) => new DOMParser().parseFromString(html, 'text/html').body.textContent?.trim() ?? ''
/** Leaves out what a programme does not publish. */
const compact = (program: Program) => Object.fromEntries(Object.entries(program).filter(([, v]) => v !== undefined && v !== '')) as unknown as Program
const unique = (programs: Program[]) => [...new Map(programs.map((p) => [p.id, p])).values()]

interface ArdTeaser {
  id: string
  mediumTitle?: string
  shortTitle?: string
  duration?: number
  broadcastedOn?: string
  images?: { aspect16x9?: { src?: string } }
  links?: { target?: { href?: string } }
}

function ardProgram(teaser: ArdTeaser, station: string): Program {
  const target = teaser.links?.target?.href
  const detail = target?.startsWith(ARD) && target.includes('/item/') ? target : undefined
  return compact({
    id: `ard:${teaser.id}`,
    title: teaser.mediumTitle ?? teaser.shortTitle ?? '',
    cover: secure(teaser.images?.aspect16x9?.src?.replace('{width}', '480')),
    date: teaser.broadcastedOn,
    duration: teaser.duration ? formatTime(teaser.duration) : undefined,
    link: detail ? `https://www.ardmediathek.de/video/${encodeURIComponent(teaser.id)}` : `https://www.ardmediathek.de/${station}`,
    detail,
  })
}

async function ardSections(station: string): Promise<Section[]> {
  const page = await json<{ widgets?: { title?: string; teasers?: ArdTeaser[] }[] }>(`${ARD}pages/${station}/home?embedded=true`)
  return (page.widgets ?? [])
    .filter((w) => w.title && w.teasers?.length)
    .map((w, n) => {
      const programs = unique(w.teasers!.map((t) => ardProgram(t, station)))
      return { id: String(n), title: w.title!, count: programs.length, load: async () => programs }
    })
}

export async function programDetail(url: string): Promise<{ description?: string; video?: string }> {
  if (!url.startsWith(ARD)) throw new Error('Unknown address')
  const page = await json<{ widgets?: { synopsis?: string; mediaCollection?: { embedded?: { streams?: { media?: { url?: string; mimeType?: string }[] }[] } } }[] }>(url)
  const widget = page.widgets?.[0]
  const media = widget?.mediaCollection?.embedded?.streams?.[0]?.media ?? []
  // A plain file plays everywhere; the adaptive list is the fallback.
  const video = media.find((m) => m.mimeType === 'video/mp4') ?? media[0]
  return { description: widget?.synopsis, video: secure(video?.url) }
}

interface ArteTeaser {
  programId?: string | null
  title?: string
  subtitle?: string | null
  shortDescription?: string | null
  teaserText?: string | null
  durationLabel?: string | null
  url?: string
  mainImage?: { url?: string }
}

const arteSections = (language: string): Section[] =>
  ARTE_PAGES.map(([code, title]) => ({
    id: code,
    title,
    load: async () => {
      const page = await json<{ zones?: { content?: { data?: ArteTeaser[] } }[] }>(`https://api.arte.tv/api/emac/v4/${language}/web/pages/${code}`)
      const teasers = (page.zones ?? []).flatMap((z) => z.content?.data ?? [])
      return unique(
        teasers
          .filter((t) => t.programId && t.title)
          .map((t) =>
            compact({
              id: `arte:${t.programId}`,
              title: t.title!,
              subtitle: t.subtitle ?? undefined,
              description: (t.shortDescription || t.teaserText)?.trim(),
              cover: secure(t.mainImage?.url?.replace('__SIZE__', '400x225')),
              duration: t.durationLabel ?? undefined,
              link: secure(t.url) ?? `https://www.arte.tv${t.url?.startsWith('/') ? t.url : `/${language}/`}`,
              // Single programmes have a player; collections only have a page.
              embed: /^\d{6}-\d{3}-[AF]$/.test(t.programId!) ? `https://www.arte.tv/embeds/${language}/${t.programId}?autoplay=true` : undefined,
            }),
          ),
      ).slice(0, 48)
    },
  }))

interface RtveVideo {
  id: string
  longTitle?: string
  title?: string
  description?: string
  imageSEO?: string
  thumbnail?: string
  htmlUrl?: string
  publicationDate?: string
  duration?: string
}

/** "28-11-2026 21:45:00" as an ISO date. */
const rtveDate = (value = '') => value.replace(/^(\d{2})-(\d{2})-(\d{4}) /, '$3-$2-$1T')

const rtveSections = (): Section[] =>
  RTVE_PROGRAMS.map(([id, title]) => ({
    id,
    title,
    load: async () => {
      const list = await json<{ page?: { items?: RtveVideo[] } }>(`https://www.rtve.es/api/programas/${id}/videos.json?size=36`)
      return (list.page?.items ?? []).map((v) =>
        compact({
          id: `rtve:${v.id}`,
          title: v.longTitle || v.title || '',
          description: plain(v.description ?? ''),
          cover: secure(v.imageSEO) ?? secure(v.thumbnail),
          date: rtveDate(v.publicationDate),
          duration: Number(v.duration) ? formatTime(Number(v.duration) / 1000) : undefined,
          link: secure(v.htmlUrl) ?? 'https://www.rtve.es/play/',
          embed: /^\d+$/.test(String(v.id)) ? `https://secure-embed.rtve.es/drmn/embed/video/${v.id}` : undefined,
        }),
      )
    },
  }))

const MVW = 'https://mediathekviewweb.de/api/query'
/** Series offered for a station that only MediathekView lists. */
const SERIES: Record<string, string[]> = {
  ZDF: ['heute-show', 'ZDF Magazin Royale', 'Terra X', 'heute journal', 'Die Anstalt', 'Markus Lanz', 'logo!'],
}
/** The same programme again for blind or deaf viewers. */
const VERSION = /Audiodeskription|Gebärdensprache|Hörfassung/

interface MvwShow {
  topic: string
  title: string
  timestamp: number
  duration: number
  url_website: string
  url_video: string
}

async function mvwPrograms(station: string, topic?: string): Promise<Program[]> {
  const queries = [{ fields: ['channel'], query: station }, ...(topic ? [{ fields: ['topic'], query: topic }] : [])]
  const response = await fetch(MVW, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ queries, sortBy: 'timestamp', sortOrder: 'desc', future: false, offset: 0, size: 60 }) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data = (await response.json()) as { result: { results: MvwShow[] } }
  return unique(
    data.result.results
      .filter((s) => secure(s.url_video) && !VERSION.test(s.title))
      .map((s) =>
        compact({
          id: `mvw:${s.url_video}`,
          title: s.title,
          subtitle: s.topic,
          date: s.timestamp ? new Date(s.timestamp * 1000).toISOString() : undefined,
          duration: s.duration ? formatTime(s.duration) : undefined,
          link: secure(s.url_website) ?? s.url_video,
          video: s.url_video,
        }),
      ),
  )
}

const mvwSections = (station: string): Section[] => [
  { id: 'new', title: 'Neu', load: () => mvwPrograms(station) },
  ...(SERIES[station] ?? []).map((topic) => ({ id: topic, title: topic, load: () => mvwPrograms(station, topic) })),
]

export async function listSections(library: Library): Promise<Section[]> {
  // The key becomes part of an address, and custom sources are not trusted.
  if (!/^[a-z0-9-]+$/i.test(library.key)) throw new Error('Unknown library')
  if (library.type === 'ard') return ardSections(library.key)
  if (library.type === 'arte') return arteSections(library.key)
  if (library.type === 'rtve') return rtveSections()
  if (library.type === 'mvw') return mvwSections(library.key)
  return []
}
