import { LanguageMenu } from '../../shared/components/LanguageMenu'
import { soonest, useAlarm } from '../../shared/alarm/store'
import { useTimeLeft } from '../../shared/alarm/time-left'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { AddSource } from './AddSource'
import { AlarmSection } from './AlarmSection'
import { RefreshSources } from './RefreshSources'
import { SettingsFrame, type SettingsBlock } from './SettingsFrame'
import { GestureSection } from './GestureSection'
import { HiddenSection } from './HiddenSection'
import { InstallSection } from './InstallSection'
import { TickerSection } from './TickerSection'
import { POSITIONS, type PlayerPosition } from '../../shared/player/layout'
import { BackupSection } from './BackupSection'
import { ShareSection } from './ShareSection'
import { SourcesSection } from './SourcesSection'
import { ThemeSection } from './ThemeSection'
import { VersionSection } from './VersionSection'
import { UpdateAllSection } from './UpdateAllSection'
import { VocabularySection } from './VocabularySection'
import { TranscriptionSection } from './TranscriptionSection'
import { VaultSection } from './VaultSection'

export function SettingsPage() {
  const t = useT()
  const left = useTimeLeft()
  const first = useAlarm((s) => soonest(s.alarms.filter((a) => !a.minutes)))
  const { playerPosition, setPlayerPosition, playerInCard, showEmpty, keepPlaying } = usePrefs()
  const blocks: SettingsBlock[] = [
    { id: 'version', icon: 'data', title: t('version'), content: <VersionSection /> },
    { id: 'refresh', icon: 'refresh', title: t('sourcesTitle'), content: <RefreshSources /> },
    { id: 'hidden', icon: 'hide', title: t('hiddenChannels'), content: <HiddenSection /> },
    { id: 'alarm', icon: 'alarm', title: `${t('alarm')}${left(first)}`, short: t('alarm'), content: <AlarmSection /> },
    { id: 'gestures', icon: 'gesture', title: t('gestures'), content: <GestureSection /> },
    {
      id: 'language', icon: 'web', title: t('language'), content: (
        <>
          <LanguageMenu />
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showEmpty} onChange={(e) => usePrefs.setState({ showEmpty: e.target.checked })} />
            {t('showEmpty')}
          </label>
        </>
      ),
    },
    { id: 'install', icon: 'phone', title: t('installApp'), content: <InstallSection /> },
    { id: 'qr', icon: 'plus', title: t('addByQr'), content: <AddSource /> },
    { id: 'data', icon: 'data', title: t('data'), content: <BackupSection /> },
    { id: 'appearance', icon: 'palette', title: t('appearance'), content: <ThemeSection /> },
    {
      id: 'player', icon: 'palette', title: t('playerPlace'), content: (
        <>
          <select className="field" aria-label={t('playerPlace')} value={playerPosition} onChange={(e) => setPlayerPosition(e.target.value as PlayerPosition)}>
            {POSITIONS.map((p) => <option key={p} value={p}>{t(`place.${p}`)}</option>)}
          </select>
          <p className="mt-1 text-sm opacity-70">{t('playerPlaceNote')}</p>
          <label className="mt-3 flex items-center gap-2">
            <input type="checkbox" checked={playerInCard} onChange={(e) => usePrefs.setState({ playerInCard: e.target.checked, playerPanel: 'normal' })} />
            {t('playerInCard')}
          </label>
          <p className="mt-1 text-sm opacity-70">{t('playerInCardNote')}</p>
          <label className="mt-3 flex items-center gap-2">
            <input type="checkbox" checked={keepPlaying} onChange={(e) => usePrefs.setState({ keepPlaying: e.target.checked })} />
            {t('keepPlaying')}
          </label>
          <p className="mt-1 text-sm opacity-70">{t('keepPlayingNote')}</p>
        </>
      ),
    },
    { id: 'headlines', icon: 'article', title: t('headlines'), content: <TickerSection /> },
    { id: 'phone', icon: 'phone', title: t('openOnPhone'), content: <ShareSection /> },
    { id: 'accounts', icon: 'key', title: t('accounts'), content: <VaultSection /> },
    { id: 'sources', icon: 'plus', title: t('customSources'), content: <SourcesSection /> },
    { id: 'vocabulary', icon: 'vocabulary', title: t('vocabulary'), content: <VocabularySection /> },
    { id: 'update-all', icon: 'update', title: t('updateAllTitle'), content: <UpdateAllSection /> },
    { id: 'transcription', icon: 'text', title: t('transcription'), content: <TranscriptionSection /> },
  ]
  return <SettingsFrame blocks={blocks} />
}
