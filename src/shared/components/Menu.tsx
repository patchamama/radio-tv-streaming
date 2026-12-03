import { useEffect, useRef, useState, type ReactNode } from 'react'

export interface MenuOption {
  value: string
  text: string
  icon: ReactNode
  lang?: string
}

interface Props {
  label: string
  value: string
  options: MenuOption[]
  buttonClass: string
  /** Show only the icon of the chosen option on the button. */
  compact?: boolean
  align?: 'left' | 'right'
  onChange: (value: string) => void
}

/** Drop-down single choice: closes on selection, Escape or a press outside. */
export function Menu({ label, value, options, buttonClass, compact, align = 'right', onChange }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const chosen = options.find((o) => o.value === value) ?? options[0]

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
      <button ref={toggle} type="button" className={`flex cursor-pointer items-center gap-2 ${buttonClass}`} aria-haspopup="menu" aria-expanded={open}
        aria-label={`${label}: ${chosen.text}`} title={label} onClick={() => setOpen(!open)}>
        {chosen.icon}
        {!compact && <span>{chosen.text}</span>}
        <span aria-hidden="true" className="text-xs">▾</span>
      </button>
      {open && (
        <ul role="menu" aria-label={label} className={`absolute z-30 mt-1 w-52 rounded-xl border border-slate-200 bg-white p-1 text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${align === 'left' ? 'left-0' : 'right-0'}`}>
          {options.map((o) => (
            <li key={o.value} role="none">
              <button type="button" role="menuitemradio" aria-checked={o.value === value} lang={o.lang} autoFocus={o.value === value}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 aria-checked:font-semibold dark:hover:bg-slate-800"
                onClick={() => { onChange(o.value); setOpen(false) }}>
                {o.icon}
                <span className="flex-1">{o.text}</span>
                {o.value === value && <span aria-hidden="true">✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
