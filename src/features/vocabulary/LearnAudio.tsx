import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../shared/components/Icon'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { useLlm } from '../../shared/llm/config'
import { saveFile } from '../../shared/save-file'
import { ProgressBar } from '../../shared/speech/ProgressBar'
import { readClip } from '../../shared/vocabulary/clips'
import { encodeMp3 } from '../../shared/vocabulary/encode'
import { assemble, decodeMono, passes, RATE, type Pieces } from '../../shared/vocabulary/learn-audio'
import { canSpeak, llmKey, speakInBrowser, speakWithModel, unlockSpeech } from '../../shared/vocabulary/speech-out'
import type { Entry } from '../../shared/vocabulary/store'
import { playOnce, wordRange } from '../../shared/vocabulary/word-sound'
import { toneOf, toneSamples } from '../../shared/vocabulary/beep-sounds'
import { spokenForm } from '../../shared/vocabulary/separable'
import { wakeBeeps } from './beep'
import { VoiceOptions } from './VoiceOptions'

/** The audio to study by ear: every word of the chosen ones, heard live or kept as one MP3. */
export function LearnAudio({ entries, selected }: { entries: Entry[]; selected: number }) {
  const t = useT()
  const prefs = usePrefs()
  const llm = useLlm()
  const words = entries.filter((e) => e.translation)
  const [progress, setProgress] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [mp3, setMp3] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])
  useEffect(() => () => void (mp3 && URL.revokeObjectURL(mp3)), [mp3])
  const languages = [...new Set(words.flatMap((e) => (prefs.learnSource !== 'original' ? [e.lang, e.into] : [e.into])))]
  const talks = canSpeak(llm)

  /** The word, from the sound heard when it has one and that is what is wanted, and otherwise spoken. */
  const wordSound = async (e: Entry): Promise<Float32Array | null> => {
    const range = wordRange(e)
    let original: Float32Array | null = null
    if (prefs.learnSource !== 'voice' && range && e.clip) {
      const clip = await readClip(e.id, e.clip.type).catch(() => null)
      if (clip) original = await decodeMono(clip, RATE, range.start, range.end)
    }
    if (original && prefs.learnSource === 'original') return original
    const voice = await spoken(spokenForm(e.word))
    if (!original || !voice) return original ?? voice
    // Both: what was heard, a short wait, and the same word said by the voice.
    const out = new Float32Array(original.length + RATE / 2 + voice.length)
    out.set(original)
    out.set(voice, original.length + RATE / 2)
    return out
  }
  const spoken = async (text: string): Promise<Float32Array | null> => decodeMono(await speakWithModel(text, prefs.llmVoice, llm, llmKey(llm)), RATE)

  const make = async () => {
    abort.current?.abort()
    const mine = (abort.current = new AbortController())
    setMessage('')
    setProgress(0)
    if (mp3) setMp3(null)
    try {
      const tone = toneOf(prefs.beepSound)
      const pieces: Pieces = { word: wordSound, meaning: (e) => spoken(e.translation ?? ''), beep: tone ? toneSamples(tone, 'start', RATE) : new Float32Array() }
      const sound = await assemble(words, { direction: prefs.learnDirection, gap: prefs.learnGap, rate: RATE }, pieces, setProgress, mine.signal)
      if (!sound.length) throw new Error(t('laNoWords'))
      const blob = await encodeMp3(sound as Float32Array<ArrayBuffer>, RATE)
      setMp3(URL.createObjectURL(blob))
      setMessage(t('laDone'))
    } catch (error) {
      if (!mine.signal.aborted) setMessage(`${t('laFailed')}: ${error instanceof Error ? error.message : String(error)}`)
    }
    setProgress(null)
  }

  /** The same, but heard as it goes, with the voices of the browser. */
  const listen = async () => {
    abort.current?.abort()
    const mine = (abort.current = new AbortController())
    // Pressed by a touch: the voices are woken now, before any wait.
    unlockSpeech()
    wakeBeeps()
    setMessage('')
    setPlaying(true)
    const wait = (seconds: number) => new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, seconds * 1000)
      mine.signal.addEventListener('abort', () => { clearTimeout(timer); resolve() }, { once: true })
    })
    try {
      for (const way of passes(prefs.learnDirection)) {
        for (const e of words) {
          const say = async (kind: 'word' | 'meaning') => {
            if (mine.signal.aborted) return
            if (kind === 'word') {
              const range = wordRange(e)
              if (prefs.learnSource !== 'voice' && range) await playOnce(e, range, mine.signal)
              if (prefs.learnSource === 'original' && range) return
              if (prefs.learnSource === 'both' && range) await wait(0.4)
              if (mine.signal.aborted) return
              return void (await speakInBrowser(spokenForm(e.word), e.lang, prefs.ttsVoices[e.lang]) || setMessage(t('laNoVoice')))
            }
            return void (await speakInBrowser(e.translation ?? '', e.into, prefs.ttsVoices[e.into]) || setMessage(t('laNoVoice')))
          }
          const beep = async () => {
            const { beep: sound } = await import('./beep')
            sound('start')
            await wait(0.3)
          }
          const [first, second] = way === 'forward' ? (['word', 'meaning'] as const) : (['meaning', 'word'] as const)
          await say(first)
          await wait(prefs.learnGap)
          if (!mine.signal.aborted) await beep()
          await say(second)
          await wait(1)
          if (mine.signal.aborted) return
        }
      }
    } finally {
      setPlaying(false)
    }
  }

  return (
    <section className="space-y-3" aria-label={t('vAudio')}>
      <p className="text-sm opacity-80">{t('laIntro')}</p>
      <p className="text-sm">{t('laWords').replace('{count}', String(words.length)).replace('{selected}', String(selected))}</p>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          {t('laDirection')}
          <select className="field" value={prefs.learnDirection} onChange={(e) => usePrefs.setState({ learnDirection: e.target.value as 'forward' | 'reverse' | 'both' })}>
            <option value="forward">{t('laForward')}</option>
            <option value="reverse">{t('laReverse')}</option>
            <option value="both">{t('laBoth')}</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          {t('laGap')}
          <input className="field w-20" type="number" min={0.5} max={10} step={0.5} value={prefs.learnGap} onChange={(e) => usePrefs.setState({ learnGap: Math.min(10, Math.max(0.5, Number(e.target.value) || 1)) })} />
        </label>
        <label className="flex items-center gap-2">
          {t('laSource')}
          <select className="field" value={prefs.learnSource} onChange={(e) => usePrefs.setState({ learnSource: e.target.value as 'original' | 'voice' | 'both' })}>
            <option value="original">{t('laOriginal')}</option>
            <option value="voice">{t('laVoice')}</option>
            <option value="both">{t('laBothSources')}</option>
          </select>
        </label>
      </div>
      <VoiceOptions languages={languages} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn" disabled={!words.length || prefs.ttsEngine !== 'browser'} onClick={() => (playing ? abort.current?.abort() : void listen())}>
          <Icon name="play" size={16} />{t(playing ? 'laStop' : 'laPlay')}
        </button>
        <button type="button" className="btn-primary" disabled={!words.length || !talks || progress !== null} onClick={() => void make()}>{t('laMake')}</button>
      </div>
      {!talks && <p className="text-sm opacity-70">{t('laNeedModel')}</p>}
      {progress !== null && <ProgressBar value={progress} label={t('laMaking')} />}
      {message && <p role="status" className="text-sm">{message}</p>}
      {mp3 && (
        <div className="flex flex-wrap items-center gap-3">
          <audio controls src={mp3} aria-label={t('vAudio')} />
          <button type="button" className="btn" onClick={() => void fetch(mp3).then((r) => r.blob()).then((b) => saveFile('learning-audio.mp3', b))}><Icon name="download" size={16} />MP3</button>
        </div>
      )}
    </section>
  )
}
