import { useEffect, useMemo, useState } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { useRecordings, type Recording } from '../../shared/recording/store'
import type { Line } from '../../shared/speech/session'
import { Examples } from './Examples'
import { WordChart } from './WordChart'
import { countWords } from './word-stats'

const TOPS = [10, 20, 30, 50]
const NONE: Line[] = []

/** The words said most in a saved transcript, and where each of them is said. */
export function Stats({ recording: r }: { recording: Recording }) {
  const t = useT()
  const lines = useRecordings((s) => s.lines[r.id]) ?? NONE
  const [kind, setKind] = useState<'bars' | 'slices'>('bars')
  const [top, setTop] = useState(10)
  const [chosen, setChosen] = useState<string | null>(null)
  useEffect(() => {
    void useRecordings.getState().load(r.id)
  }, [r.id])
  const words = useMemo(() => countWords(lines, r.language), [lines, r.language])
  const found = words.find((w) => w.key === chosen)
  if (!words.length) return <p className="mt-2 text-sm">{t('noTextYet')}</p>
  return (
    <div className="word-stats mt-3">
      <div className="mb-2 flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          {t('chartKind')}
          <select className="field" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="bars">{t('chartBars')}</option>
            <option value="slices">{t('chartSlices')}</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          {t('howMany')}
          <select className="field" value={top} onChange={(e) => setTop(Number(e.target.value))}>
            {TOPS.map((n) => <option key={n} value={n}>Top {n}</option>)}
          </select>
        </label>
        <span className="opacity-70">{t('differentWords').replace('{count}', String(words.length))}</span>
      </div>
      <WordChart words={words.slice(0, top)} kind={kind} chosen={chosen} onChoose={setChosen} />
      {found ? <Examples recording={r} lines={lines} found={found} /> : <p className="hint">{t('chooseWord')}</p>}
    </div>
  )
}
