import { useCallback, useEffect, useRef, useState } from 'react'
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
import { createRelay, type Relay } from './relay'
import { DelayNow, ExtraDelay, SoundStartsIn } from './SoundDelay'
import { saveText } from '../../shared/speech/save'
import { SettingsToggle } from '../../shared/speech/SettingsToggle'
import { TextZoom, zoomStyle } from '../../shared/speech/TextZoom'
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
  /** Sound and text can be kept together where the sound is read from the broadcast or the player; a picture cannot be delayed with it. */
  const syncable = !track.video && input !== 'microphone' && (track.live || mode === 'live')
  const delay = useRef<Delay>(null)
  const relay = useRef<Relay>(null)
  /** The delay the text needs, without what is added by hand. */
  const needed = useRef(0)
  const extra = usePrefs((s) => s.syncExtra)
  const zoom = usePrefs((s) => s.textZoom)
  const settings = usePrefs((s) => s.transcriptSettings)
  /** Which way the sound is being delayed: a delayed copy of the player, or its own reading. */
  const [way, setWay] = useState<'copy' | 'reading' | null>(null)
  const [first, setFirst] = useState(0)
  /** How long before its sound the last line was there. */
  const [lead, setLead] = useState<number | null>(null)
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
  // Sound delayed by hand leaves its text that many seconds ahead.
  const clock = useCallback(() => (relay.current ? relay.current.heard() + usePrefs.getState().syncExtra : null), [])
  const count = useWordFlow(whole ? NONE : lines, way !== null || (!track.live && input !== 'microphone'), way === 'copy' && late !== null ? Math.max(0, late - extra) : 0, way === 'reading' ? clock : undefined)
  const back = useRewind(track)
  useEffect(() => {
    delay.current?.quiet(back.where === 'replay')
    relay.current?.quiet(back.where === 'replay')
  }, [back.where, late])
  useEffect(() => {
    if (delay.current?.seconds != null) delay.current.set(needed.current + extra)
    relay.current?.extra(extra)
  }, [extra])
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
  }, [follow, writing, current, count, zoom, settings])

  const start = async () => {
    const abort = new AbortController()
    const engine = createEngine()
    // Made now, while the press of the button still allows it: Safari starts no sound later.
    const output = sync && syncable && track.live && window.AudioContext ? new AudioContext() : null
    void output?.resume()
    abort.signal.addEventListener('abort', () => void output?.close()?.catch(() => {}), { once: true })
    stop.current = () => {
      abort.abort()
      engine.close()
      setRunning(false)
      setStatus('')
      setProgress(null)
      setHeld(false)
      setLead(null)
    }
    const position = () => (track.live ? null : usePlayer.getState().time)
    setRunning(true)
    setLines([])
    setLead(null)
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
      needed.current = Math.max(SHORTEST, usePrefs.getState().syncDelay)
      const told = (kind: 'copy' | 'reading') => (seconds: number | null) => {
        setLate(seconds)
        if (seconds === null) setWay(null)
        else if (kind === 'copy') setWay((now) => {
          if (!now) setFirst(seconds)
          return kind
        })
      }
      delay.current = synced && track.live ? createDelay(needed.current + usePrefs.getState().syncExtra, told('copy')) : null
      relay.current = null
      let hold: ReturnType<typeof holdForText> | null = null
      /** Whether the lines are timed by the player itself, being copied from it. */
      let copying = false
      const measure = (line: Line) => {
        if (!element || input === 'microphone') return
        const heard = relay.current?.heard()
        if (heard !== undefined) setLead(heard < 0 ? null : line.start - heard)
        else if (copying) setLead((delay.current?.seconds ?? 0) - (element.currentTime - line.start))
        else if (!track.live) setLead(line.start - element.currentTime)
      }
      const keepPace = (line: Line) => {
        measure(line)
        if (delay.current?.seconds == null || !element) return
        const longer = nextDelay(needed.current, element.currentTime - needed.current - line.start)
        if (longer === needed.current) return
        needed.current = longer
        delay.current.set(longer + usePrefs.getState().syncExtra)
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
          onUpTo: (seconds) => {
            hold?.upTo(seconds)
            relay.current?.release(seconds)
          },
        })
      if (input === 'microphone') return await run(microphoneChunks(position, abort.signal), position)
      // Live capture is already in step with playback, so nothing is skipped or held back.
      const fromPlayer = element
        ? () => {
            back.timedBy(true)
            hold?.done()
            copying = true
            return run(playerChunks(element, abort.signal, delay.current ?? undefined), () => null)
          }
        : null
      const direct = () => {
        back.timedBy(false)
        copying = false
        // A recording is read ahead of what sounds: it only has to wait for its text.
        if (synced && !track.live && element) hold = holdForText(element, abort.signal, setHeld)
        const chunks = streamChunks(track.url, position() ?? 0, abort.signal)
        const over = new AbortController()
        const end = () => over.abort()
        abort.signal.addEventListener('abort', end, { once: true })
        if (synced && track.live && element && output) {
          relay.current = createRelay(output, element, over.signal, usePrefs.getState().syncExtra, told('reading'))
          setWay('reading')
        }
        const own = relay.current
        async function* relayed() {
          for await (const chunk of chunks) {
            own!.push(chunk)
            yield chunk
          }
        }
        return run(own ? relayed() : chunks, position).then(() => hold?.done(), (error) => {
          hold?.done()
          // Another way of reading is tried next: it starts with the player as it was.
          if (own) {
            end()
            relay.current = null
          }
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

  const open = running || lines.length > 0
  /** Folded away only around a transcript: before it, they are what is needed. */
  const bare = open && !settings
  return (
    <div className={`w-full${bare ? ' transcript-bare' : ''}`}>
      <div className="transcript-controls flex flex-wrap items-center gap-2">
        <button className="btn" onClick={() => (running ? stop.current() : void start())}>{running ? t('stopTranscript') : t('transcribe')}</button>
        {/* They cannot be changed while writing: the room is better used by the text. */}
        {!running && !bare && (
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
        {!running && !bare && syncable && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={sync} onChange={(e) => usePrefs.setState({ syncText: e.target.checked })} />
            {t('syncText')}
          </label>
        )}
        {running && (track.live || late !== null || lead !== null) && <DelayNow late={late} lead={lead} />}
        {running && way === 'copy' && first > 0 && <SoundStartsIn seconds={first} />}
        {running && way === 'reading' && late === null && <p role="status" className="text-sm font-semibold">{t('waitingSound')}</p>}
        {open && <SettingsToggle />}
        {!bare && sync && syncable && track.live && <ExtraDelay />}
        {open && !bare && <TextZoom />}
        {held && <p role="status" className="text-sm font-semibold">{t('waitingText')}</p>}
        {!bare && lines.length > 0 && <button className="btn" onClick={() => saveText(track.title, lines)}>{t('export')}</button>}
        {open && !bare && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={follow} onChange={(e) => usePrefs.setState({ followTranscript: e.target.checked })} />
            {t('followLast')}
          </label>
        )}
        {back.where && <button className="btn-primary" onClick={back.live}>{t('backToLive')}</button>}
        <p role="status" className="text-sm opacity-70">{back.lost ? t('notKept') : status}</p>
      </div>
      {kept && !bare && (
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
        <ol ref={list} aria-live="polite" aria-relevant="additions" className="transcript" style={zoomStyle(zoom)}>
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
