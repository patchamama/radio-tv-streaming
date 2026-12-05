import { usePrefs } from '../i18n/prefs'
import { usePicking } from '../vocabulary/store'
import type { Line } from './session'
import { wordsOf } from './reveal'

/** The words of a line, marking the one being said; those still to come stand back. `word` is -1 for a line not being heard. */
interface Dialogue {
  before?: number
  order?: number[]
}

/** First voice plain, second in italics, third in bold, any further one in a colour of its own. */
const lookOf = (rank: number) => (rank < 1 ? '' : ` voice-${rank < 3 ? rank + 1 : 4 + ((rank - 3) % 4)}`)

/** `before` is given while a transcript is a dialogue: who spoke last before this line, if anyone. */
export function Spoken({ line, word, ahead, lang, ...voice }: { line: Line; word: number; ahead: boolean; lang: string } & Dialogue) {
  const translated = usePrefs((s) => s.translateTo)
  const picking = usePicking((s) => s.on)
  const written = line.words ? <Words line={line} word={word} ahead={ahead} lang={lang} {...voice} /> : <span lang={lang}>{picking ? <Pickable text={line.text} /> : line.text}</span>
  if (!line.translation) return picking ? <span className="min-w-0 picking">{written}</span> : written
  return (
    <span className={picking ? 'min-w-0 picking' : 'min-w-0'}>
      {written}
      <span className="translation" lang={translated || undefined}>{line.translation}</span>
    </span>
  )
}

/** A line without word times, split so that each word can be touched. */
const Pickable = ({ text }: { text: string }) => text.split(/(\s+)/).map((part, i) => (/\S/.test(part) ? <span key={i} data-word>{part}</span> : part))

function Words({ line, word, ahead, lang, ...voice }: { line: Line; word: number; ahead: boolean; lang: string } & Dialogue) {
  const dialogue = 'before' in voice
  // A line that is still coming out shows only its first words.
  const shown = line.words!.slice(0, wordsOf(line.text).length)
  const voices: (number | undefined)[] = []
  shown.forEach((w, i) => voices.push(w.speaker ?? (i ? voices[i - 1] : voice.before)))
  return (
    <span lang={lang}>
      {shown.map((w, i) => {
        const turn = dialogue && voices[i] !== (i ? voices[i - 1] : voice.before)
        const look = dialogue ? lookOf(voice.order?.indexOf(voices[i] ?? -1) ?? -1) : ''
        return (
          <span key={i}>
            {i > 0 && (turn ? <br /> : ' ')}
            {turn && '– '}
            <span data-word className={`word${ahead || (word >= 0 && i > word) ? ' is-ahead' : ''}${look}`} aria-current={i === word ? 'true' : undefined}>{w.text}</span>
          </span>
        )
      })}
    </span>
  )
}
