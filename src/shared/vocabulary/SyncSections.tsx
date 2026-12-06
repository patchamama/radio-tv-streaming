import { useT } from '../i18n/prefs'
import type { MessageKey } from '../i18n/messages'
import { SECTIONS, useSyncChoice, type Section } from './secrets-sync'

const LABEL: Record<Section, MessageKey> = { keys: 'syncSecKeys', llm: 'syncSecLlm', prefs: 'syncSecPrefs', vocabulary: 'syncSecVocab' }

/** Which parts of the settings travel to the data repository, sealed with the master password. All of them unless one is taken away. */
export function SyncSections() {
  const t = useT()
  const enabled = useSyncChoice((s) => s.enabled)
  return (
    <fieldset className="space-y-1 text-sm">
      <legend className="font-medium">{t('syncSectionsTitle')}</legend>
      {SECTIONS.map((section) => (
        <label key={section} className="flex items-start gap-2">
          <input type="checkbox" checked={enabled.includes(section)} onChange={(e) => useSyncChoice.setState({ enabled: SECTIONS.filter((s) => (s === section ? e.target.checked : enabled.includes(s))) })} />
          {t(LABEL[section])}
        </label>
      ))}
      <p className="opacity-70">{t('syncSectionsNote')}</p>
    </fieldset>
  )
}
