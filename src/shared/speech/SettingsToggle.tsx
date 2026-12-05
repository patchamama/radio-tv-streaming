import { Icon } from '../components/Icon'
import { usePrefs, useT } from '../i18n/prefs'

/** Folds away the settings around a transcript, so the text gets their room. */
export function SettingsToggle() {
  const t = useT()
  const shown = usePrefs((s) => s.transcriptSettings)
  return (
    <button type="button" className="quiet-button ml-auto" aria-expanded={shown} onClick={() => usePrefs.setState({ transcriptSettings: !shown })}>
      <Icon name="settings" size={18} />
      {t(shown ? 'hideSettings' : 'showSettings')}
    </button>
  )
}
