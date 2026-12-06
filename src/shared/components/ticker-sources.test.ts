import type { Source, Track } from '../types'
import { tickerSources } from './ticker-sources'

const s = (id: string, kind: string, edition: string, url = `https://${id}.test`) => ({ id, name: id, kind, edition, category: 'news', url, homepage: url }) as Source
const catalog = [s('radio-cu', 'radio', 'es-CU'), s('radio-de', 'radio', 'de'), s('cubadebate', 'news', 'es-CU'), s('elpais', 'news', 'es-ES'), s('zeit', 'news', 'de'), s('podcast-cu', 'podcast', 'es-CU')]
const track = (extra: Partial<Track>): Track => ({ id: 'x', title: 'x', url: 'https://x.test/y', live: true, ...extra })
const ids = (list: Source[]) => list.map((x) => x.id)

it('takes the news of the country and language of the channel, whatever language the app is shown in', () => {
  expect(ids(tickerSources(catalog, track({ id: 'radio-cu', url: 'https://radio-cu.test' }), 'de'))).toEqual(['cubadebate'])
  expect(ids(tickerSources(catalog, track({ id: 'radio-de', url: 'https://radio-de.test' }), 'es-CU'))).toEqual(['zeit'])
})

it('finds the channel of an episode through the source it belongs to', () => {
  expect(ids(tickerSources(catalog, track({ id: 'episode-1', url: 'https://cdn.test/e.mp3', live: false, channel: 'podcast-cu' }), 'de'))).toEqual(['cubadebate'])
})

it('falls back to news of the same language when the country has none, and never to another language', () => {
  const plain = [s('radio-mx', 'radio', 'es-MX'), s('elpais', 'news', 'es-ES'), s('zeit', 'news', 'de')]
  expect(ids(tickerSources(plain, track({ id: 'radio-mx', url: 'https://radio-mx.test' }), 'de'))).toEqual(['elpais'])
  expect(tickerSources([s('radio-fr', 'radio', 'fr'), s('zeit', 'news', 'de')], track({ id: 'radio-fr', url: 'https://radio-fr.test' }), 'de')).toEqual([])
})
