import type { Source, Track } from '../types'

const languageOf = (edition: string) => edition.split('-')[0]

/**
 * The news sources whose headlines go with what plays: those of the country and language of the channel, never of the language the app is shown in.
 * With no news of that country, those of the same language of other countries.
 */
export function tickerSources(catalog: Source[], track: Track, chosen: string): Source[] {
  const own = catalog.find((s) => s.url === track.url || s.id === track.id || (!!track.channel && s.id === track.channel))
  const edition = own?.edition ?? (chosen || 'de')
  const news = catalog.filter((s) => s.kind === 'news')
  const exact = news.filter((s) => s.edition === edition)
  return exact.length ? exact : news.filter((s) => languageOf(s.edition) === languageOf(edition))
}
