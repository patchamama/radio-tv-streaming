import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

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
  // The list floats over the page so a scrolling row around the button cannot clip it.
  const [place, setPlace] = useState<CSSProperties | null>(null)
  const open = place !== null
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const chosen = options.find((o) => o.value === value) ?? options[0]

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setPlace(null)
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setPlace(null)
      toggle.current?.focus()
    }
    // Once anything scrolls or resizes, the list would no longer sit under its button.
    const moved = (e: Event) => !root.current?.contains(e.target as Node) && setPlace(null)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    window.addEventListener('scroll', moved, true)
    window.addEventListener('resize', moved)
    return () => {
      window.removeEventListener('scroll', moved, true)
      window.removeEventListener('resize', moved)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const show = () => {
    const box = toggle.current!.getBoundingClientRect()
    setPlace({
      top: box.bottom + 4,
      ...(align === 'left'
        ? { left: Math.max(8, box.left) }
        : { right: Math.max(8, window.innerWidth - box.right) }),
    })
  }

  return (
    <div ref={root} className="inline-block shrink-0">
      <button
        ref={toggle}
        type="button"
        className={`flex cursor-pointer items-center gap-2 ${buttonClass}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${chosen.text}`}
        title={label}
        onClick={() => (open ? setPlace(null) : show())}
      >
        {chosen.icon}
        {!compact && <span>{chosen.text}</span>}
        <span aria-hidden="true" className="text-xs">
          ▾
        </span>
      </button>
      {open && (
        <ul
          role="menu"
          aria-label={label}
          style={place}
          className={`fixed z-30 max-h-[70vh] w-52 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100`}
        >
          {options.map((o) => (
            <li key={o.value} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={o.value === value}
                lang={o.lang}
                autoFocus={o.value === value}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 aria-checked:font-semibold dark:hover:bg-slate-800"
                onClick={() => {
                  onChange(o.value)
                  setPlace(null)
                }}
              >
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
