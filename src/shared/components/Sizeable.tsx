import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '../i18n/prefs'
import { Icon } from './Icon'

type Size = 'normal' | 'large' | 'mini'

/**
 * Lets a video fill the window, keep its place or float in a corner. Only styles change:
 * moving the video in the page would start it again.
 */
export function Sizeable({ title, className = '', onClose, onSize, children }: { title: string; className?: string; onClose?: () => void; onSize?: (size: Size) => void; children: ReactNode }) {
  const t = useT()
  const [size, setSize] = useState<Size>('normal')
  const told = useRef(onSize)
  const first = useRef(true)
  useEffect(() => {
    told.current = onSize
  })
  useEffect(() => {
    if (first.current) first.current = false
    else told.current?.(size)
  }, [size])
  useEffect(() => {
    if (size !== 'large') return
    const leave = (e: KeyboardEvent) => e.key === 'Escape' && setSize('normal')
    window.addEventListener('keydown', leave)
    return () => window.removeEventListener('keydown', leave)
  }, [size])
  const choice = (value: Size, icon: 'expand' | 'normal' | 'minimize', label: string) =>
    size !== value && (
      <button type="button" className="size-button" aria-label={label} title={label} onClick={() => setSize(value)}>
        <Icon name={icon} size={18} />
      </button>
    )
  return (
    <div role="group" aria-label={title} className={`sizeable size-${size} ${className}`}>
      <div className="size-tools">
        {choice('mini', 'minimize', t('sizeMini'))}
        {choice('normal', 'normal', t('sizeNormal'))}
        {choice('large', 'expand', t('sizeLarge'))}
        {onClose && (
          <button type="button" className="size-button" aria-label={`${t('close')}: ${title}`} title={t('close')} onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        )}
      </div>
      <div className="size-body">{children}</div>
    </div>
  )
}
