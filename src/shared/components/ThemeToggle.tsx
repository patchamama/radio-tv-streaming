import { useSyncExternalStore } from 'react'
import { usePrefs, useT } from '../i18n/prefs'
import { isDark } from '../theme'
import { Icon } from './Icon'

const device = () => window.matchMedia?.('(prefers-color-scheme: dark)')

function follow(changed: () => void) {
  const media = device()
  media?.addEventListener('change', changed)
  return () => media?.removeEventListener('change', changed)
}

/** Light or dark by one press. Following the device can be chosen again in the settings. */
export function ThemeToggle() {
  const t = useT()
  const mode = usePrefs((s) => s.mode)
  const dark = useSyncExternalStore(follow, () => isDark(mode))
  const text = t(dark ? 'toLight' : 'toDark')
  return (
    <button type="button" className="top-button shrink-0" aria-label={text} title={text} onClick={() => usePrefs.getState().setTheme({ mode: dark ? 'light' : 'dark' })}>
      <Icon name={dark ? 'sun' : 'moon'} size={22} />
    </button>
  )
}
