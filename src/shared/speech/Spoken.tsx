import { usePrefs } from '../i18n/prefs'
import type { Line } from './session'
import { wordsOf } from './reveal'

/** The words of a line, marking the one being said; those still to come stand back. `word` is -1 for a line not being heard. */
export function Spoken({ line, word, ahead, lang }: { line: Line; word: number; ahead: boolean; lang: string }) {
  const translated = usePrefs((s) => s.translateTo)
  const written = line.words ? <Words line={line} word={word} ahead={ahead} lang={lang} /> : <span lang={lang}>{line.text}</span>
  if (!line.translation) return written
  return (
    <span className="min-w-0">
      {written}
      <span className="translation" lang={translated || undefined}>{line.translation}</span>
    </span>
  )
}

function Words({ line, word, ahead, lang }: { line: Line; word: number; ahead: boolean; lang: string }) {
  // A line that is still coming out shows only its first words.
  const shown = line.words!.slice(0, wordsOf(line.text).length)
  return (
    <span lang={lang}>
      {shown.map((w, i) => (
        <span key={i}>
          {i > 0 && ' '}
          <span className={ahead || (word >= 0 && i > word) ? 'word is-ahead' : 'word'} aria-current={i === word ? 'true' : undefined}>{w.text}</span>
        </span>
      ))}
    </span>
  )
}
