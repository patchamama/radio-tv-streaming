import type { ReactNode } from 'react'
import { usePrefs } from '../i18n/prefs'
import { usePhone } from './usePhone'

/** Menu and section labels honour the "text, icons or both" preference. The text always stays readable by assistive tools. */
export function Labeled({ icon, text, always }: { icon: ReactNode; text: string; always?: boolean }) {
  const preferred = usePrefs((s) => s.display)
  // "Show all" must stay recognisable even in icon mode.
  const phone = usePhone()
  const resolved = preferred === 'auto' ? (phone ? 'icons' : 'both') : preferred
  const display = always && resolved === 'icons' ? 'both' : resolved
  return (
    <span className="inline-flex items-center gap-1.5" title={display === 'icons' ? text : undefined}>
      {display !== 'text' && icon}
      <span className={display === 'icons' ? 'sr-only' : undefined}>{text}</span>
    </span>
  )
}
