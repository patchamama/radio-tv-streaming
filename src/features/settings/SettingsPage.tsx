import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../shared/components/Icon'
import { LanguageMenu } from '../../shared/components/LanguageMenu'
import { Labeled } from '../../shared/components/Labeled'
import { soonest, useAlarm } from '../../shared/alarm/store'
import { useTimeLeft } from '../../shared/alarm/time-left'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { MODELS, type ModelId } from '../../shared/models'
import { GPU_TRIAL } from '../../shared/speech/engine'
import { AddSource } from './AddSource'
import { AlarmSection } from './AlarmSection'
import { RefreshSources } from './RefreshSources'
import { GestureSection } from './GestureSection'
import { InstallSection } from './InstallSection'
import { TickerSection } from './TickerSection'
import { POSITIONS, type PlayerPosition } from '../../shared/player/layout'
import { BackupSection } from './BackupSection'
import { ShareSection } from './ShareSection'
import { SourcesSection } from './SourcesSection'
import { ThemeSection } from './ThemeSection'
import { VersionSection } from './VersionSection'
import { VaultSection } from './VaultSection'

function Block({ title, icon, children }: { title: string; icon: IconName; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h3 className="mb-2 text-lg font-semibold"><Labeled icon={<Icon name={icon} />} text={title} always /></h3>
      {children}
    </section>
  )
}

export function SettingsPage() {
  const t = useT()
  const { model, setModel } = usePrefs()
  const left = useTimeLeft()
  const first = useAlarm((s) => soonest(s.alarms))
  const { playerPosition, setPlayerPosition, playerInCard, showEmpty, gpu } = usePrefs()
  return (
    <>
      <Block icon="data" title={t('version')}><VersionSection /></Block>
      <Block icon="refresh" title={t('sourcesTitle')}><RefreshSources /></Block>
      <Block icon="alarm" title={`${t('alarm')}${left(first)}`}><AlarmSection /></Block>
      <Block icon="gesture" title={t('gestures')}><GestureSection /></Block>
      <Block icon="web" title={t('language')}>
        <LanguageMenu />
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showEmpty} onChange={(e) => usePrefs.setState({ showEmpty: e.target.checked })} />
          {t('showEmpty')}
        </label>
      </Block>
      <Block icon="phone" title={t('installApp')}><InstallSection /></Block>
      <Block icon="plus" title={t('addByQr')}><AddSource /></Block>
      <Block icon="data" title={t('data')}><BackupSection /></Block>
      <Block icon="palette" title={t('appearance')}><ThemeSection /></Block>
      <Block icon="palette" title={t('playerPlace')}>
        <select className="field" aria-label={t('playerPlace')} value={playerPosition} onChange={(e) => setPlayerPosition(e.target.value as PlayerPosition)}>
          {POSITIONS.map((p) => <option key={p} value={p}>{t(`place.${p}`)}</option>)}
        </select>
        <p className="mt-1 text-sm opacity-70">{t('playerPlaceNote')}</p>
        <label className="mt-3 flex items-center gap-2">
          <input type="checkbox" checked={playerInCard} onChange={(e) => usePrefs.setState({ playerInCard: e.target.checked, playerPanel: 'normal' })} />
          {t('playerInCard')}
        </label>
        <p className="mt-1 text-sm opacity-70">{t('playerInCardNote')}</p>
      </Block>
      <Block icon="article" title={t('headlines')}><TickerSection /></Block>
      <Block icon="phone" title={t('openOnPhone')}><ShareSection /></Block>
      <Block icon="key" title={t('accounts')}><VaultSection /></Block>
      <Block icon="plus" title={t('customSources')}><SourcesSection /></Block>
      <Block icon="text" title={t('transcription')}>
        <select className="field" aria-label={t('model')} value={model} onChange={(e) => setModel(e.target.value as ModelId)}>
          {Object.entries(MODELS).map(([id, m]) => (
            <option key={id} value={id}>{m.label} — {m.mb[0]} MB (CPU) / {m.mb[1]} MB (GPU)</option>
          ))}
        </select>
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={gpu} onChange={(e) => {
            // Switching it on again gives a device another chance.
            localStorage.removeItem(GPU_TRIAL)
            usePrefs.setState({ gpu: e.target.checked })
          }} />
          {t('useGpu')}
        </label>
      </Block>
    </>
  )
}
