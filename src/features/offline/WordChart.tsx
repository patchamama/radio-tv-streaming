import { useT } from '../../shared/i18n/prefs'
import type { WordCount } from './word-stats'

/** More slices than this cannot be told apart: the rest is put together. */
const SLICES = 7

interface Props {
  words: WordCount[]
  kind: 'bars' | 'slices'
  chosen: string | null
  onChoose: (key: string) => void
}

export function WordChart({ words, kind, chosen, onChoose }: Props) {
  const t = useT()
  const times = (n: number) => t('timesSaid').replace('{count}', String(n))
  if (kind === 'bars') {
    const most = words[0]?.count ?? 1
    return (
      <ol aria-label={t('mostUsed')} className="word-bars">
        {words.map((w) => (
          <li key={w.key}>
            <button type="button" aria-pressed={chosen === w.key} title={`${w.word}: ${times(w.count)}`} onClick={() => onChoose(w.key)}>
              <span className="truncate">{w.word}</span>
              <span aria-hidden="true" className="word-track"><span style={{ width: `${(100 * w.count) / most}%` }} /></span>
              <span className="tabular-nums">{w.count}</span>
            </button>
          </li>
        ))}
      </ol>
    )
  }
  const shown = words.slice(0, SLICES)
  const rest = words.slice(SLICES).reduce((sum, w) => sum + w.count, 0)
  const parts = [...shown.map((w, i) => ({ key: w.key as string | null, name: w.word, count: w.count, colour: `var(--viz-${i + 1})` })), ...(rest ? [{ key: null, name: t('otherWords'), count: rest, colour: 'var(--viz-rest)' }] : [])]
  const total = parts.reduce((sum, p) => sum + p.count, 0)
  const share = (n: number) => `${Math.round((100 * n) / total)} %`
  const point = (turn: number) => `${(Math.sin(2 * Math.PI * turn)).toFixed(4)} ${(-Math.cos(2 * Math.PI * turn)).toFixed(4)}`
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((sum, p) => sum + p.count, 0) / total)
  return (
    <div className="word-pie">
      <svg viewBox="-1.05 -1.05 2.1 2.1" role="img" aria-label={t('mostUsed')}>
        {parts.map((p, i) => {
          const from = starts[i]
          const to = from + p.count / total
          const props = { fill: p.colour, className: p.key && chosen === p.key ? 'is-chosen' : undefined, onClick: () => p.key && onChoose(p.key) }
          const title = <title>{`${p.name}: ${times(p.count)} (${share(p.count)})`}</title>
          return parts.length === 1
            ? <circle key={p.name} r="1" {...props}>{title}</circle>
            : <path key={p.name} d={`M0 0 L${point(from)} A1 1 0 ${to - from > 0.5 ? 1 : 0} 1 ${point(to)} Z`} {...props}>{title}</path>
        })}
      </svg>
      <ul>
        {parts.map((p) => (
          <li key={p.name}>
            <button type="button" disabled={!p.key} aria-pressed={p.key ? chosen === p.key : undefined} onClick={() => p.key && onChoose(p.key)}>
              <span aria-hidden="true" className="word-swatch" style={{ background: p.colour }} />
              <span className="min-w-0 truncate">{p.name}</span>
              <span className="tabular-nums opacity-70">{p.count} · {share(p.count)}</span>
            </button>
          </li>
        ))}
        {words.slice(SLICES).map((w) => (
          <li key={w.key} className="word-more">
            <button type="button" aria-pressed={chosen === w.key} onClick={() => onChoose(w.key)}>
              <span aria-hidden="true" className="word-swatch" />
              <span className="min-w-0 truncate">{w.word}</span>
              <span className="tabular-nums opacity-70">{w.count}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
