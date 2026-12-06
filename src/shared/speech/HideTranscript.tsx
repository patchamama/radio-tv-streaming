import { Icon } from '../components/Icon'
import { usePrefs, useT } from '../i18n/prefs'

/** Folds away the text of a transcript; what is being written goes on. */
export function HideTranscript() {
  const t = useT()
  const hidden = usePrefs((s) => s.transcriptHidden)
  return (
    <button type="button" className="btn" aria-pressed={hidden} onClick={() => usePrefs.setState({ transcriptHidden: !hidden })}>
      <Icon name={hidden ? 'unfold' : 'fold'} size={16} />
      {t(hidden ? 'showTranscript' : 'hideTranscript')}
    </button>
  )
}
