import { useState, type ReactNode } from 'react'
import { Icon, type IconName } from '../../shared/components/Icon'
import { LanguageMenu } from '../../shared/components/LanguageMenu'
import { Labeled } from '../../shared/components/Labeled'
import { cacheClear } from '../../shared/cache/db'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { merge, type Stamped } from '../../shared/library/merge'
import { useLibrary, type LibraryData } from '../../shared/library/store'
import { MODELS, type ModelId } from '../../shared/models'
import { InstallSection } from './InstallSection'
import { ShareSection } from './ShareSection'
import { SourcesSection } from './SourcesSection'
import { ThemeSection } from './ThemeSection'
import { VaultSection } from './VaultSection'

const NAMES: (keyof LibraryData)[] = ['favorites', 'bookmarks', 'sources']

function Block({ title, icon, children }: { title: string; icon: IconName; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h3 className="mb-2 text-lg font-semibold"><Labeled icon={<Icon name={icon} />} text={title} /></h3>
      {children}
    </section>
  )
}

function exportLibrary() {
  const state = useLibrary.getState()
  const blob = new Blob([JSON.stringify(Object.fromEntries(NAMES.map((n) => [n, state[n]])), null, 1)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'radio-tv-streaming-library.json'
  a.click()
  URL.revokeObjectURL(a.href)
}

async function importLibrary(file: File) {
  const data = JSON.parse(await file.text()) as Partial<LibraryData>
  for (const name of NAMES) {
    const incoming = data[name]
    if (incoming) useLibrary.getState().absorb({ [name]: merge<Stamped>(useLibrary.getState()[name], incoming) })
  }
}

export function SettingsPage() {
  const t = useT()
  const { model, setModel } = usePrefs()
  const [message, setMessage] = useState('')
  return (
    <>
      <Block icon="web" title={t('language')}><LanguageMenu /></Block>
      <Block icon="palette" title={t('appearance')}><ThemeSection /></Block>
      <Block icon="phone" title={t('openOnPhone')}><ShareSection /></Block>
      <Block icon="phone" title={t('installApp')}><InstallSection /></Block>
      <Block icon="key" title={t('accounts')}><VaultSection /></Block>
      <Block icon="plus" title={t('customSources')}><SourcesSection /></Block>
      <Block icon="text" title={t('transcription')}>
        <select className="field" aria-label={t('model')} value={model} onChange={(e) => setModel(e.target.value as ModelId)}>
          {Object.entries(MODELS).map(([id, m]) => (
            <option key={id} value={id}>{m.label} — {m.mb[0]} MB (CPU) / {m.mb[1]} MB (GPU)</option>
          ))}
        </select>
      </Block>
      <Block icon="data" title={t('data')}>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn" onClick={exportLibrary}>{t('export')}</button>
          <label className="text-sm">
            {t('import')}{' '}
            <input type="file" accept="application/json" onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void importLibrary(file).then(() => setMessage(t('synced')), () => setMessage(t('loadError')))
            }} />
          </label>
          <button className="btn" onClick={() => void cacheClear().then(() => setMessage(t('synced')))}>{t('clearCache')}</button>
          <p role="status" className="text-sm">{message}</p>
        </div>
      </Block>
    </>
  )
}
