import { usePrefs, useT } from '../i18n/prefs'

/** Folds away the settings around a transcript, so the text gets their room. */
export function SettingsToggle() {
  const t = useT()
  const shown = usePrefs((s) => s.transcriptSettings)
  return (
    <button type="button" className="btn text-sm" aria-expanded={shown} onClick={() => usePrefs.setState({ transcriptSettings: !shown })}>
      {t(shown ? 'hideSettings' : 'showSettings')}
    </button>
  )
}
