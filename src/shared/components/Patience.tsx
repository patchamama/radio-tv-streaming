import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePrefs, useT } from '../i18n/prefs'
import { Icon } from './Icon'
import { Snail } from './Snail'

/** Shorter waits need no company. */
const AFTER = 800

/** Keeps company during a wait: a drawing in the middle of the screen that lets everything be pressed. */
export function Patience({ label }: { label: string }) {
  const t = useT()
  const wanted = usePrefs((s) => s.waitArt)
  const [late, setLate] = useState(false)
  const [waved, setWaved] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), AFTER)
    return () => clearTimeout(timer)
  }, [])
  if (!wanted || !late || waved) return null
  return createPortal(
    <div className="patience">
      <div className="patience-card">
        <button type="button" className="size-button patience-close" aria-label={t('close')} title={t('close')} onClick={() => setWaved(true)}>
          <Icon name="close" size={16} />
        </button>
        <Snail label={t('snail')} />
        <p className="font-semibold">{label}</p>
        <p className="text-sm opacity-70">{t('patienceNote')}</p>
      </div>
    </div>,
    document.body,
  )
}
