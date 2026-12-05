import { useEffect, useState } from 'react'
import { useT } from '../i18n/prefs'
import { ChangeList } from './ChangeList'
import { changesSince } from './changes'

/** The version whose changes were last read here. */
export const SEEN = 'rg-seen-version'

/** After an update, what came since the version used before. `returning` tells that the app was used here already. */
export function WhatsNew({ returning }: { returning: boolean }) {
  const t = useT()
  const [changes, setChanges] = useState(() => {
    const seen = localStorage.getItem(SEEN)
    return seen || returning ? changesSince(seen, __APP_VERSION__) : []
  })
  useEffect(() => {
    // With nothing to tell, this version counts as read.
    if (!changes.length) localStorage.setItem(SEEN, __APP_VERSION__)
  }, [changes])
  if (!changes.length) return null
  return (
    <div className="whats-new">
      <div role="dialog" aria-label={t('whatsNew')} className="whats-new-card">
        <h2 className="text-lg font-bold">{t('whatsNew')}</h2>
        <ChangeList changes={changes} />
        <button type="button" className="btn-primary self-end" autoFocus onClick={() => setChanges([])}>{t('close')}</button>
      </div>
    </div>
  )
}
