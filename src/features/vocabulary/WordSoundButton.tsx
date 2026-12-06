import { Icon } from '../../shared/components/Icon'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import type { Entry } from '../../shared/vocabulary/store'
import { useRangePlayer, wordRange } from '../../shared/vocabulary/word-sound'

/** A sound icon after the word that plays the word alone, taken out of the sound it was heard in. Nothing without times for it, or when it is switched off. */
export function WordSoundButton({ entry }: { entry: Entry }) {
  const t = useT()
  const on = usePrefs((s) => s.wordSound)
  const player = useRangePlayer(entry)
  const range = wordRange(entry)
  if (!on || !range) return null
  return (
    <button type="button" className="icon-action word-sound" aria-pressed={player.playing} aria-label={`${t('hearWord')}: ${entry.word}`} title={t('hearWord')} onClick={() => (player.playing ? player.stop() : void player.play(range))}>
      <Icon name="play" size={14} />
    </button>
  )
}

/** The whole sentence, to hear it from the table. */
export function SentenceSoundButton({ entry }: { entry: Entry }) {
  const t = useT()
  const player = useRangePlayer(entry)
  if (!entry.clip) return null
  return (
    <>
      <button type="button" className="btn" aria-pressed={player.playing} onClick={() => (player.playing ? player.stop() : void player.play(null))}>
        <Icon name="play" size={16} />{t(player.playing ? 'vStopSentence' : 'vHearSentence')}
      </button>
      {player.missing && <span role="status" className="text-sm">{t('soundGone')}</span>}
    </>
  )
}
