import { useEffect, useState, type ReactNode } from 'react'
import { Icon, type IconName } from '../../shared/components/Icon'
import { Labeled } from '../../shared/components/Labeled'
import { useT } from '../../shared/i18n/prefs'

export interface SettingsBlock {
  id: string
  title: string
  /** The name in the links, where the title carries something that changes. */
  short?: string
  icon: IconName
  content: ReactNode
}

function go(id: string) {
  const section = document.getElementById(`set-${id}`)
  section?.scrollIntoView?.({ block: 'start', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  section?.querySelector('h3')?.focus({ preventScroll: true })
}

/** The settings with links to their sections at the start; on wide screens they can fill the window. */
export function SettingsFrame({ blocks }: { blocks: SettingsBlock[] }) {
  const t = useT()
  const [full, setFull] = useState(false)
  useEffect(() => {
    if (!full) return
    const leave = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false)
    window.addEventListener('keydown', leave)
    document.documentElement.classList.add('settings-open-full')
    return () => {
      window.removeEventListener('keydown', leave)
      document.documentElement.classList.remove('settings-open-full')
    }
  }, [full])
  const size = t(full ? 'leaveFullScreen' : 'fullScreen')
  return (
    <div className={`settings${full ? ' settings-max' : ''}`}>
      <div className="settings-top">
        <nav aria-label={t('settingsSections')} className="settings-links">
          {blocks.map((b) => (
            <button key={b.id} type="button" className="btn" aria-label={`${t('goTo')} ${b.short ?? b.title}`} onClick={() => go(b.id)}>
              <Icon name={b.icon} size={16} />{b.short ?? b.title}
            </button>
          ))}
        </nav>
        <button type="button" className="icon-action settings-size" aria-label={size} title={size} onClick={() => setFull(!full)}>
          <Icon name={full ? 'normal' : 'expand'} />
        </button>
      </div>
      <div className="settings-blocks">
        {blocks.map((b) => (
          <section key={b.id} id={`set-${b.id}`} className="mb-8">
            <h3 tabIndex={-1} className="mb-2 text-lg font-semibold"><Labeled icon={<Icon name={b.icon} />} text={b.title} always /></h3>
            {b.content}
          </section>
        ))}
      </div>
    </div>
  )
}
