import { useEffect, useState } from 'react'
import { findGif, gifQuery, giphyKey, type Gif } from '../../shared/giphy'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import type { Entry } from '../../shared/vocabulary/store'

/** A GIF that may go with the word, looked for in English when the word has an English meaning. Nothing without the key. */
export function WordGif({ entry }: { entry: Entry }) {
  const t = useT()
  const on = usePrefs((s) => s.giphy)
  const key = on ? giphyKey() : ''
  /** The GIF with the word it was found for: another word has none until its own arrives. */
  const [found, setFound] = useState<{ word: string; gif: Gif | null } | null>(null)
  const word = gifQuery(entry)
  useEffect(() => {
    if (!key) return
    const abort = new AbortController()
    findGif(word, key, abort.signal).then((gif) => setFound({ word, gif })).catch(() => {})
    return () => abort.abort()
  }, [word, key])
  const gif = key && found?.word === word ? found.gif : null
  if (!gif) return null
  return (
    <figure className="practice-gif">
      <img src={gif.url} alt={t('giphyAlt')} loading="lazy" referrerPolicy="no-referrer" />
      <figcaption className="text-xs opacity-70"><a className="link" href={gif.page} target="_blank" rel="noopener noreferrer">{t('giphyPowered')}</a></figcaption>
    </figure>
  )
}
