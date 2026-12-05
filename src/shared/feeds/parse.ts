import { XMLParser } from 'fast-xml-parser'
import { chaptersOf } from '../chapters'
import type { FeedItem } from '../types'

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  processEntities: false,
  parseTagValue: false,
  isArray: (name) => name === 'item' || name === 'entry',
})

/* eslint-disable @typescript-eslint/no-explicit-any */
type Node = any

// The names of the characters from 160 to 255, in order.
const LATIN = 'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml'

const ENTITIES: Record<string, string> = {
  ...Object.fromEntries(LATIN.split(' ').map((name, i) => [name, String.fromCharCode(160 + i)])),
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', sbquo: '‚', ldquo: '“', rdquo: '”', bdquo: '„', hellip: '…', euro: '€', bull: '•',
}

const decode = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/gi, (m, e: string) => {
    if (e[0] !== '#') return ENTITIES[e] ?? ENTITIES[e.toLowerCase()] ?? m
    const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))
    return code <= 0x10ffff ? String.fromCodePoint(code) : m
  })

const raw = (v: Node): string => (Array.isArray(v) ? raw(v[0]) : typeof v === 'object' ? raw(v?.['#text'] ?? '') : String(v ?? ''))

const text = (v: Node) =>
  decode(decode(raw(v)).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()

export const safeUrl = (url: string) => (/^https?:\/\//i.test(url) ? url : '')

const url = (v: Node) => safeUrl(decode(raw(v)).trim())

function linkOf(item: Node): string {
  const links = [item.link].flat()
  const alternate = links.find((l) => l?.['@href'] && (l['@rel'] ?? 'alternate') === 'alternate')
  return url(alternate ? alternate['@href'] : links[0])
}

const isoDate = (v: Node) => {
  const time = Date.parse(raw(v).trim())
  return Number.isNaN(time) ? undefined : new Date(time).toISOString()
}

function imageOf(item: Node, media: Node): string | undefined {
  const enclosure = [item.enclosure].flat().find((e) => /^image\//.test(e?.['@type'] ?? ''))
  const candidates = [
    item['itunes:image']?.['@href'],
    [media?.['media:thumbnail'] ?? item['media:thumbnail']].flat()[0]?.['@url'],
    [item['media:content']].flat().find((m) => /image/.test(`${m?.['@medium']} ${m?.['@type']}`))?.['@url'],
    enclosure?.['@url'],
    /<img[^>]+src=["']([^"']+)/i.exec(decode(raw(item['content:encoded'] ?? item.description)))?.[1],
  ]
  // Only secure images: anything else would be blocked on the published page.
  return candidates.map((c) => decode(raw(c)).trim()).find((c) => c.startsWith('https://'))
}

function toItem(item: Node, sourceId: string): FeedItem {
  const media = item['media:group']
  const enclosure = [item.enclosure].flat().find((e) => /^audio\//.test(e?.['@type'] ?? '') || /\.(mp3|m4a|aac|ogg)(\?|$)/i.test(e?.['@url'] ?? ''))
  const views = media?.['media:community']?.['media:statistics']?.['@views']
  const link = linkOf(item)
  const title = text(item.title)
  const videoId = /^[\w-]{1,20}$/.test(raw(item['yt:videoId'])) ? raw(item['yt:videoId']) : undefined
  // The index needs the line breaks that the summary loses.
  const chapters = videoId ? chaptersOf(decode(decode(raw(media?.['media:description'])))) : []
  return {
    id: `${sourceId}:${raw(item.guid ?? item.id) || link || title}`,
    sourceId,
    title,
    link,
    summary: text(item.description ?? item.summary ?? media?.['media:description']).slice(0, 400),
    image: imageOf(item, media),
    date: isoDate(item.pubDate ?? item['dc:date'] ?? item.published ?? item.updated),
    audioUrl: enclosure ? url(enclosure['@url']) || undefined : undefined,
    videoId,
    chapters: chapters.length ? chapters : undefined,
    views: views === undefined ? undefined : Number(views),
    duration: raw(item['itunes:duration']) || undefined,
  }
}

export const byDate = (a: FeedItem, b: FeedItem) => (b.date ?? '').localeCompare(a.date ?? '')

export function parseFeed(xml: string, sourceId: string, limit = 30): FeedItem[] {
  const doc: Node = parser.parse(xml)
  const items: Node[] = doc.rss?.channel?.item ?? doc['rdf:RDF']?.item ?? doc.feed?.entry ?? []
  return items.map((i) => toItem(i, sourceId)).sort(byDate).slice(0, limit)
}
