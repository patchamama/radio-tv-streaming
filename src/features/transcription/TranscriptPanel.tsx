import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { MODELS } from '../../shared/models'
import { playerElement } from '../../shared/player/element'
import { usePlayer } from '../../shared/player/store'
import { canRecord } from '../../shared/recording/capture'
import { RecordingTimer } from '../../shared/recording/RecordingTimer'
import { useRecordings } from '../../shared/recording/store'
import type { Track } from '../../shared/types'
import { createEngine, modelKept } from '../../shared/speech/engine'
import { fitInPlayer } from '../../shared/speech/fit'
import { currentLine, shownLines, useHeardLine, useWordFlow } from '../../shared/speech/reveal'
import { createDelay, nextDelay, SHORTEST, type Delay } from './delay'
import { holdForText } from './hold'
import { useRewind } from './useRewind'
import { downloadAudio, transcribeAll } from './full'
import { canCapture, playerChunks } from './player-tap'
import { transcribe, type Chunk, type Line } from '../../shared/speech/session'
import { withFallback } from './fallback'
import { audioDuration, fileChunks, microphoneChunks, streamChunks } from '../../shared/speech/sources'

const LANGUAGES = ['de', 'en', 'es']
const NONE: Line[] = []

export function TranscriptPanel({ track }: { track: Track }) {
  const t = useT()
  const model = usePrefs((s) => s.model)
  const [language, setLanguage] = useState('de')
  const [input, setInput] = useState<'player' | 'stream' | 'microphone'>('player')
  const [mode, setMode] = useState<'live' | 'full'>('live')
  const [progress, setProgress] = useState<number | null>(null)
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState('')
  const [lines, setLines] = useState<Line[]>([])
  /** Whether the lines are a finished transcript, shown at once. */
  const [whole, setWhole] = useState(false)
  const stop = useRef<() => void>(() => {})
  const list = useRef<HTMLOListElement>(null)
  const sync = usePrefs((s) => s.syncText)
  /** Sound and text can be kept together where the player is what is transcribed; a picture cannot be delayed with it. */
  const syncable = !track.video && input === 'player' && (track.live || mode === 'live')
  const delay = useRef<Delay>(null)
  /** Seconds the sound is playing late; null when it is not. */
  const [late, setLate] = useState<number | null>(null)
  const [held, setHeld] = useState(false)

  useEffect(() => () => stop.current(), [])
  // Pausing, going back or closing a broadcast being written down loses what is sent meanwhile:
  // from then on it is saved with its text over a connection of its own.
  const keeping = running && track.live && canRecord(track)
  const sounding = usePlayer((s) => s.sounding && s.track?.url === track.url)
  const heardBefore = useRef(false)
  const spoken = useRef(language)
  const carryOn = useRef<(() => void) | null>(null)
  useEffect(() => {
    spoken.current = language
    carryOn.current = keeping ? () => void useRecordings.getState().start(track, spoken.current) : null
  })
  useEffect(() => {
    if (heardBefore.current && !sounding) carryOn.current?.()
    heardBefore.current = sounding
  }, [sounding])
  useEffect(() => () => {
    // Only when the player lets go of the track: stopping the transcription says to stop.
    if (usePlayer.getState().track?.url !== track.url) carryOn.current?.()
  }, [track.url])
  const kept = useRecordings((s) => Object.values(s.items).find((r) => r.capture === 'on' && r.track.url === track.url))
  // Live capture and the microphone deliver words after they were heard: nothing to wait for.
  const count = useWordFlow(whole ? NONE : lines, late !== null || (!track.live && input !== 'microphone'), late ?? 0)
  const back = useRewind(track)
  useEffect(() => {
    delay.current?.quiet(back.where === 'replay')
  }, [back.where, late])
  const heard = useHeardLine(lines, whole || back.where === 'video')
  const visible = whole ? lines : shownLines(lines, count)
  const current = back.where === 'replay' ? currentLine(visible, back.at) : whole || back.where === 'video' ? heard : visible.length - 1
  const follow = usePrefs((s) => s.followTranscript)
  /** Writing goes on at the end; hearing something earlier goes on around that line. */
  const writing = !whole && !back.where
  useEffect(() => {
    const box = list.current
    if (!follow || !box) return
    fitInPlayer(box)
    const line = box.children[current] as HTMLElement | undefined
    if (writing) box.scrollTo?.({ top: box.scrollHeight })
    else if (line) box.scrollTo?.({ top: line.offsetTop - (box.clientHeight - line.offsetHeight) / 2 })
  }, [follow, writing, current, count])

  const start = async () => {
    const abort = new AbortController()
    const engine = createEngine()
    stop.current = () => {
      abort.abort()
      engine.close()
      setRunning(false)
      setStatus('')
      setProgress(null)
      setHeld(false)
    }
    const position = () => (track.live ? null : usePlayer.getState().time)
    setRunning(true)
    setLines([])
    setWhole(false)
    back.forget()
    try {
      // The same figures mean something else when nothing is downloaded: say which it is.
      const kept = await modelKept(MODELS[model].repo)
      const loading = t(kept ? 'loadingModel' : 'downloadingModel')
      setStatus(loading)
      const device = await engine.load(MODELS[model].repo, (p) => setStatus(`${loading} ${p}%`))
      if (abort.signal.aborted) return
      setStatus(`${MODELS[model].label} — ${device === 'webgpu' ? 'GPU' : 'CPU'}`)
      if (mode === 'full' && !track.live) {
        // Playback keeps going: the file is fetched separately and the model runs in its own worker.
        setStatus(t('downloading'))
        setProgress(0)
        const data = await downloadAudio(track.url, abort.signal, setProgress)
        setStatus(`${t('transcribing')} — ${device === 'webgpu' ? 'GPU' : 'CPU'}`)
        setProgress(0)
        const result = await transcribeAll(fileChunks(data), {
          duration: audioDuration(data),
          recognize: (audio) => engine.recognizeTimed(audio, language),
          signal: abort.signal,
          onProgress: setProgress,
        })
        if (abort.signal.aborted) return
        setLines(result)
        setWhole(true)
        engine.close()
        setRunning(false)
        setProgress(null)
        setStatus(t('transcriptReady'))
        return
      }
      const element = playerElement.current
      const synced = sync && syncable
      delay.current = synced && track.live ? createDelay(Math.max(SHORTEST, usePrefs.getState().syncDelay), setLate) : null
      let hold: ReturnType<typeof holdForText> | null = null
      const keepPace = (line: Line) => {
        const now = delay.current?.seconds
        if (now == null || !element) return
        const longer = nextDelay(now, element.currentTime - now - line.start)
        if (longer === now) return
        delay.current!.set(longer)
        usePrefs.setState({ syncDelay: longer })
      }
      const run = (chunks: AsyncIterable<Chunk>, at: () => number | null) =>
        transcribe(track.live ? back.keep(chunks, input === 'microphone') : chunks, {
          recognize: (audio) => engine.recognize(audio, language),
          position: at,
          signal: abort.signal,
          onLine: (line) => {
            keepPace(line)
            setLines((all) => [...all, line])
          },
          onUpTo: (seconds) => hold?.upTo(seconds),
        })
      if (input === 'microphone') return await run(microphoneChunks(position, abort.signal), position)
      // Live capture is already in step with playback, so nothing is skipped or held back.
      const fromPlayer = element
        ? () => {
            back.timedBy(true)
            hold?.done()
            return run(playerChunks(element, abort.signal, delay.current ?? undefined), () => null)
          }
        : null
      const direct = () => {
        back.timedBy(false)
        // A recording is read ahead of what sounds: it only has to wait for its text.
        if (synced && !track.live && element) hold = holdForText(element, abort.signal, setHeld)
        return run(streamChunks(track.url, position() ?? 0, abort.signal), position).then(() => hold?.done(), (error) => {
          hold?.done()
          throw error
        })
      }
      // Where the player cannot be captured (Safari), reading the address is the way that works.
      const ahead = synced && !track.live
      const order = input === 'stream' || ahead || !(element && canCapture(element)) ? [direct, fromPlayer] : [fromPlayer, direct]
      await withFallback(order.filter((a) => a !== null), () => abort.signal.aborted, () => setStatus(t('tapFallback')))
    } catch (error) {
      if (!abort.signal.aborted) {
        console.warn('Transcription failed:', error)
        setProgress(null)
        engine.close()
        setRunning(false)
        setStatus(t(input === 'microphone' ? 'micError' : 'transcribeError'))
      }
    }
  }

  const save = () => {
    const text = lines.map((l) => `[${formatTime(l.start)}] ${l.text}`).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([`${track.title}\n\n${text}\n`], { type: 'text/plain' }))
    a.download = 'transcript.txt'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="w-full">
      <div className="transcript-controls flex flex-wrap items-center gap-2">
        <button className="btn" onClick={() => (running ? stop.current() : void start())}>{running ? t('stopTranscript') : t('transcribe')}</button>
        {/* They cannot be changed while writing: the room is better used by the text. */}
        {!running && (
          <>
            <select className="field" aria-label={t('audioLanguage')} value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
            </select>
            {!track.live && (
              <select className="field" aria-label={t('transcriptMode')} value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
                <option value="live">{t('modeLive')}</option>
                <option value="full">{t('modeFull')}</option>
              </select>
            )}
            {(track.live || mode === 'live') && (<select className="field" aria-label={t('audioInput')} value={input} onChange={(e) => setInput(e.target.value as typeof input)}>
              <option value="player">{t('inputPlayer')}</option>
              <option value="stream">{t('inputStream')}</option>
              <option value="microphone">{t('inputMic')}</option>
            </select>)}
          </>
        )}
        {!running && syncable && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={sync} onChange={(e) => usePrefs.setState({ syncText: e.target.checked })} />
            {t('syncText')}
          </label>
        )}
        {late !== null && <p role="status" className="text-sm font-semibold">{t('delayed').replace('{seconds}', String(late))}</p>}
        {held && <p role="status" className="text-sm font-semibold">{t('waitingText')}</p>}
        {lines.length > 0 && <button className="btn" onClick={save}>{t('export')}</button>}
        {(running || lines.length > 0) && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={follow} onChange={(e) => usePrefs.setState({ followTranscript: e.target.checked })} />
            {t('followLast')}
          </label>
        )}
        {back.where && <button className="btn-primary" onClick={back.live}>{t('backToLive')}</button>}
        <p role="status" className="text-sm opacity-70">{back.lost ? t('notKept') : status}</p>
      </div>
      {kept && (
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
          <span role="status">{t('savingBackground')}</span> <RecordingTimer recording={kept} />
        </p>
      )}
      {progress !== null && (
        <div className="mt-2 flex items-center gap-2 text-sm">
          <progress className="h-2 flex-1" max={1} value={progress} aria-label={status} />
          <span>{Math.round(progress * 100)}%</span>
        </div>
      )}
      {visible.length > 0 && (
        <ol ref={list} aria-live="polite" aria-relevant="additions" className="transcript">
          {visible.map((l, i) => (
            <li key={`${l.start}-${i}`} aria-current={i === current ? 'true' : undefined} className="flex gap-2">
              <button className="link shrink-0 self-start whitespace-nowrap" onClick={() => {
                if (!track.live) return usePlayer.getState().play(track, Math.floor(l.start))
                carryOn.current?.()
                back.to(l.start)
              }}>{formatTime(l.start)}</button>
              <span lang={language}>{l.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
