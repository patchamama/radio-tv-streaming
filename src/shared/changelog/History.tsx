import { useState } from 'react'
import { Icon } from '../components/Icon'
import { useT } from '../i18n/prefs'
import { ChangeList } from './ChangeList'
import { CHANGES } from './changes'

export function History() {
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <div className="flex w-full flex-col items-start gap-2">
      <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="inline-flex items-center gap-2"><Icon name="history" size={18} />{t('changeHistory')}</span>
      </button>
      {open && <div className="max-h-96 w-full overflow-y-auto"><ChangeList changes={CHANGES} /></div>}
    </div>
  )
}
