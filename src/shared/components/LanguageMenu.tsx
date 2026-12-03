import { useEffect, useRef, useState } from 'react'
import { LANGS, type Lang } from '../i18n/messages'
import { usePrefs, useT } from '../i18n/prefs'
import { Flag } from './Flag'

const NAMES: Record<Lang, string> = { es: 'Español', en: 'English', de: 'Deutsch' }

export function LanguageMenu() {
  const t = useT()
  const { lang, setLang } = usePrefs()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <div ref={root} className="relative inline-block">
      <button ref={toggle} type="button" className="btn flex items-center gap-2" aria-haspopup="menu" aria-expanded={open}
        aria-label={`${t('language')}: ${NAMES[lang]}`} title={t('language')} onClick={() => setOpen(!open)}>
        <Flag code={lang} />
        <span>{NAMES[lang]}</span>
        <span aria-hidden="true" className="text-xs">▾</span>
      </button>
      {open && (
        <ul role="menu" aria-label={t('language')} className="absolute left-0 z-30 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1 text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          {LANGS.map((l) => (
            <li key={l} role="none">
              <button type="button" role="menuitemradio" aria-checked={l === lang} lang={l} autoFocus={l === lang}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 aria-checked:font-semibold dark:hover:bg-slate-800"
                onClick={() => { setLang(l); setOpen(false) }}>
                <Flag code={l} />
                <span className="flex-1">{NAMES[l]}</span>
                {l === lang && <span aria-hidden="true">✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
