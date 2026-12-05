import { useEffect, useRef, useState } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { askModel } from '../../shared/vocabulary/translate'

/** Asks the language model about every card, one after another, until it is done or told to stop. */
export function ImproveAll({ ids }: { ids: string[] }) {
  const t = useT()
  const [done, setDone] = useState<number | null>(null)
  const [failed, setFailed] = useState(0)
  const stop = useRef(false)
  useEffect(() => () => void (stop.current = true), [])

  const run = async () => {
    stop.current = false
    setFailed(0)
    const all = [...ids]
    for (let i = 0; i < all.length && !stop.current; i++) {
      setDone(i)
      if (!(await askModel(all[i]))) setFailed((n) => n + 1)
    }
    setDone(null)
  }

  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
      {done === null ? (
        <button type="button" className="btn" onClick={() => void run()}>{t('improveAll').replace('{count}', String(ids.length))}</button>
      ) : (
        <>
          <button type="button" className="btn" onClick={() => void (stop.current = true)}>{t('stopImproving')}</button>
          <span role="status">{done + 1} / {ids.length}</span>
        </>
      )}
      {failed > 0 && <span role="status">{t('notImproved').replace('{count}', String(failed))}</span>}
    </div>
  )
}
