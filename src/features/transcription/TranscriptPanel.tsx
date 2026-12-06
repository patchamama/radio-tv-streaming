import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ToolbarSlot } from '../../shared/player/toolbar'
import { Icon } from '../../shared/components/Icon'
import { Patience } from '../../shared/components/Patience'
import { isFramed } from '../../shared/player/framed'
import { useKeepWriting } from './keep'
import { VocabularyBar } from '../../shared/vocabulary/VocabularyBar'
import { spokenLanguage } from '../../shared/recording/language'
import { createHealth } from './health'
import { Reserve } from './ReserveChip'
import { formatTime } from '../../shared/format'
import { createWatch, smallerModel } from '../../shared/speech/adapt'
import { ProgressBar } from '../../shared/speech/ProgressBar'
import { Pick } from './Pick'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { MODELS, type ModelId } from '../../shared/models'
import { playerElement } from '../../shared/player/element'
import { useStreamAudio } from '../../shared/player/stream-audio'
import { usePlayer } from '../../shared/player/store'
import { canRecord } from '../../shared/recording/capture'
import { useAwake } from '../../shared/recording/wake'
import { RecordingTimer } from '../../shared/recording/RecordingTimer'
import { useRecordings } from '../../shared/recording/store'
import type { Track } from '../../shared/types'
import { createEngine, modelKept } from '../../shared/speech/engine'
import { createTranslator } from '../../shared/speech/translator'
import { bringIntoView, fitInPlayer } from '../../shared/speech/fit'
import { HideTranscript } from '../../shared/speech/HideTranscript'
import { StudyViewButton, useStudyClass } from '../../shared/speech/study-view'
import { currentLine, shownLines, useHeardLine, useWordFlow } from '../../shared/speech/reveal'
import { createDelay, MARGIN, nextDelay, SHORTEST, type Delay } from './delay'
import { holdForText } from './hold'
import { createRelay, type Relay } from './relay'
import { DelayNow, SoundStartsIn } from './SoundDelay'
import { useDialogue } from '../../shared/speech/useDialogue'
import { Spoken } from '../../shared/speech/Spoken'
import { useSpoken } from '../../shared/speech/useSpoken'
import { saveText } from '../../shared/speech/save'
import { SettingsToggle } from '../../shared/speech/SettingsToggle'
import { TextZoom, zoomStyle } from '../../shared/speech/TextZoom'
import { useRewind } from './useRewind'
import { downloadAudio, transcribeAll } from './full'
import { canCapture, playerChunks } from './player-tap'
import { addLine } from '../../shared/speech/repeats'
import { createVoices, turnsOf } from '../../shared/speech/speakers'
import { asHeard, transcribe, type Chunk, type Line } from '../../shared/speech/session'
import { withFallback } from './fallback'
import { audioDuration, fileChunks, microphoneChunks, streamChunks } from '../../shared/speech/sources'

const LANGUAGES: [string, string][] = [['de', 'Deutsch'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português']]
const NONE: Line[] = []

export function TranscriptPanel({ track }: { track: Track }) {
  const t = useT()
  const model = usePrefs((s) => s.model)
  const [language, setLanguage] = useState(() => usePrefs.getState().edition.split('-')[0] || 'de')
  /** Chosen by hand: then the language of the station is no longer asked. */
  const chosen = useRef(false)
  useEffect(() => {
    let gone = false
    void spokenLanguage(track).then((spoken) => !gone && !chosen.current && setLanguage(spoken))
    return () => void (gone = true)
  }, [track])
  /** A programme in the frame of its publisher: its sound cannot be read, only heard. */
  const framed = isFramed(track)
  const [input, setInput] = useState(() => (framed ? 'microphone' : useKeepWriting.getState().input))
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
  const feed = useStreamAudio((s) => s.feed)
  /** A picture can wait for its text where its player hands out the sound it has loaded ahead. */
  const picture = !!track.video && !!track.live && !!feed
  /** Sound and text can be kept together where the sound is read from the broadcast or the player. */
  const syncable = (!track.video || picture) && input !== 'microphone' && (track.live || mode === 'live')
  /** Whether the picture on screen is being held for its text. */
  const [timed, setTimed] = useState(false)
  const delay = useRef<Delay>(null)
  const relay = useRef<Relay>(null)
  /** The delay the text needs, without what is added by hand. */
  const needed = useRef(0)
  const zoom = usePrefs((s) => s.textZoom)
  const into = usePrefs((s) => s.translateTo)
  /** Why there is no translation although one was asked for. */
  const [untranslated, setUntranslated] = useState(false)
  const settings = usePrefs((s) => s.transcriptSettings)
  const hidden = usePrefs((s) => s.transcriptHidden)
  /** Which way the sound is being delayed: a delayed copy of the player, or its own reading. */
  const [way, setWay] = useState<'copy' | 'reading' | null>(null)
  const [first, setFirst] = useState(0)
  /** How long before its sound the last line was there. */
  const [lead, setLead] = useState<number | null>(null)
  /** Seconds the sound is playing late; null when it is not. */
  const [late, setLate] = useState<number | null>(null)
  const [held, setHeld] = useState(false)
  /** How far the text got, and the second being heard, to tell the reserve between them. */
  const upTo = useRef<number>(null)
  const heardAt = useRef<() => number | null>(() => null)
  const ranOut = useRef(() => {})
  const reserve = useCallback(() => {
    const heard = track.live ? heardAt.current() : null
    return heard === null || upTo.current === null ? null : upTo.current - heard
  }, [track.live])

  useEffect(() => () => stop.current(), [])
  // A screen that goes out stops the writing.
  useAwake(running)
  // Pausing, going back or closing a broadcast being written down loses what is sent meanwhile:
  // from then on it is saved with its text over a connection of its own.
  const keeping = running && track.live && canRecord(track)
  const sounding = usePlayer((s) => s.sounding && s.track?.url === track.url)
  const heardBefore = useRef(false)
  /** Whether the player is stopped to wait for text, which is no pause of the listener. */
  const holding = useRef(false)
  const spoken = useRef(language)
  const carryOn = useRef<(() => void) | null>(null)
  useEffect(() => {
    spoken.current = language
    carryOn.current = keeping ? () => void useRecordings.getState().start(track, spoken.current) : null
  })
  useEffect(() => {
    if (heardBefore.current && !sounding && !holding.current) carryOn.current?.()
    heardBefore.current = sounding
  }, [sounding])
  useEffect(() => () => {
    const next = usePlayer.getState().track
    // Only when the player lets go of the track: stopping the transcription says to stop.
    if (next?.url === track.url) return
    // On another broadcast the writing goes on there; anything else ends it.
    if (useKeepWriting.getState().wanted && next?.live && !isFramed(next)) return
    if (useKeepWriting.getState().wanted) useKeepWriting.setState({ wanted: false })
    carryOn.current?.()
  }, [track.url])
  const kept = useRecordings((s) => Object.values(s.items).find((r) => r.capture === 'on' && r.track.url === track.url))
  // Live capture and the microphone deliver words after they were heard: nothing to wait for.
  // Delayed sound leaves its text a moment ahead.
  const clock = useCallback(() => (relay.current ? relay.current.heard() + MARGIN : null), [])
  const count = useWordFlow(whole ? NONE : lines, timed || way !== null || (!track.live && input !== 'microphone'), timed ? -MARGIN : way === 'copy' && late !== null ? Math.max(0, late - MARGIN) : 0, way === 'reading' ? clock : undefined)
  const back = useRewind(track)
  useEffect(() => {
    delay.current?.quiet(back.where === 'replay')
    relay.current?.quiet(back.where === 'replay')
  }, [back.where, late])
  const heard = useHeardLine(lines, whole || back.where === 'video')
  // With word times and a known place in the sound, whole lines show and the voice is followed through them.
  const timedWords = !!lines.at(-1)?.words
  const replayAt = back.where === 'replay' ? back.at : null
  const followable = timedWords && (replayAt !== null || whole || back.where === 'video' || way !== null || timed || (!track.live && input !== 'microphone'))
  const place = useCallback(() => {
    if (replayAt !== null) return replayAt
    if (running) return heardAt.current()
    const el = playerElement.current
    return el && (!el.paused || el.currentTime > 0) ? el.currentTime : null
  }, [replayAt, running])
  const spokenAt = useSpoken(lines, followable ? place : null)
  const karaoke = followable && !back.where && !whole
  const visible = whole || karaoke ? lines : shownLines(lines, count)
  const dialogue = useDialogue(visible)
  const current = spokenAt ? spokenAt[0] : back.where === 'replay' ? currentLine(visible, back.at) : whole || back.where === 'video' ? heard : karaoke ? -1 : visible.length - 1
  const follow = usePrefs((s) => s.followTranscript)
  /** Writing goes on at the end; hearing something earlier goes on around that line. */
  const writing = !whole && !back.where
  useEffect(() => {
    const box = list.current
    if (!follow || !box) return
    fitInPlayer(box)
    const line = box.children[current] as HTMLElement | undefined
    if (writing && !karaoke) box.scrollTo?.({ top: box.scrollHeight })
    else if (line) box.scrollTo?.({ top: line.offsetTop - (box.clientHeight - line.offsetHeight) / 2 })
    // The player itself may have been scrolled away from the list.
    const shown = writing && !karaoke ? box.lastElementChild : line
    if (shown instanceof HTMLElement) bringIntoView(shown)
  }, [follow, writing, karaoke, current, count, zoom, settings])

  const start = async () => {
    const abort = new AbortController()
    let engine = createEngine()
    /** Kept through a change of model, so that each voice keeps its number. */
    const voices = createVoices()
    let translator: ReturnType<typeof createTranslator> | null = null
    // Made now, while the press of the button still allows it: Safari starts no sound later.
    const output = sync && syncable && track.live && !picture && window.AudioContext ? new AudioContext() : null
    void output?.resume()
    abort.signal.addEventListener('abort', () => void output?.close()?.catch(() => {}), { once: true })
    stop.current = () => {
      abort.abort()
      engine.close()
      translator?.close()
      setRunning(false)
      setStatus('')
      setProgress(null)
      setHeld(false)
      setLead(null)
      setTimed(false)
      holding.current = false
    }
    const position = () => (track.live || framed ? null : usePlayer.getState().time)
    const wait = (waiting: boolean) => {
      holding.current = waiting
      setHeld(waiting)
    }
    useKeepWriting.setState({ wanted: track.live, input })
    upTo.current = null
    heardAt.current = () => null
    setRunning(true)
    setUntranslated(false)
    setLines([])
    setLead(null)
    setWhole(false)
    back.forget()
    try {
      const said = chosen.current ? language : await spokenLanguage(track)
      if (abort.signal.aborted) return
      setLanguage(said)
      spoken.current = said
      const target = usePrefs.getState().translateTo
      const translating = !!target && target !== said
      // Translating takes its share of the device: a lighter model writes meanwhile.
      const chosenModel = usePrefs.getState().model
      const writer = (translating && smallerModel(chosenModel)) || chosenModel
      /** The text in the other language; nothing when it cannot be had. */
      const translated = async (text: string) => {
        if (!translator || !text) return undefined
        return translator.translate(text).catch((error) => void console.warn('Translation failed:', error))
      }
      if (translating) {
        const made = createTranslator(said, target)
        setStatus(t('loadingTranslator'))
        try {
          await made.load((p) => !abort.signal.aborted && setProgress(p / 100))
          if (abort.signal.aborted) return made.close()
          translator = made
        } catch (error) {
          console.warn('The translator could not be loaded:', error)
          made.close()
          if (abort.signal.aborted) return
          setUntranslated(true)
        }
        setProgress(null)
      }
      // The same figures mean something else when nothing is downloaded: say which it is.
      const kept = await modelKept(MODELS[writer].repo)
      const loading = t(kept ? 'loadingModel' : 'downloadingModel')
      setStatus(loading)
      const device = await engine.load(MODELS[writer].repo, (p) => setProgress(p / 100))
      if (abort.signal.aborted) return
      setProgress(null)
      setStatus(`${MODELS[writer].label} — ${device === 'webgpu' ? 'GPU' : 'CPU'}`)
      if (mode === 'full' && !track.live) {
        // Playback keeps going: the file is fetched separately and the model runs in its own worker.
        setStatus(t('downloading'))
        setProgress(0)
        const data = await downloadAudio(track.url, abort.signal, setProgress)
        setStatus(`${t('transcribing')} — ${device === 'webgpu' ? 'GPU' : 'CPU'}`)
        setProgress(0)
        const result = await transcribeAll(fileChunks(data), {
          duration: audioDuration(data),
          recognize: (audio) => engine.recognizeTimed(audio, said),
          signal: abort.signal,
          onProgress: setProgress,
        })
        if (abort.signal.aborted) return
        for (const line of result) {
          line.translation = await translated(line.text)
          if (abort.signal.aborted) return
        }
        setLines(result)
        setWhole(true)
        engine.close()
        translator?.close()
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
      delay.current = synced && track.live && !picture ? createDelay(needed.current + MARGIN, told('copy')) : null
      relay.current = null
      let hold: ReturnType<typeof holdForText> | null = null
      /** Whether the lines are timed by the player itself, being copied from it. */
      let copying = false
      const measure = (line: Line) => {
        if (!element || input === 'microphone') return
        const heard = relay.current?.heard()
        if (hold && picture) setLead(line.start - element.currentTime)
        else if (heard !== undefined) setLead(heard < 0 ? null : line.start - heard)
        else if (copying) setLead((delay.current?.seconds ?? 0) - (element.currentTime - line.start))
        else if (!track.live) setLead(line.start - element.currentTime)
      }
      const keepPace = (line: Line) => {
        measure(line)
        if (delay.current?.seconds == null || !element) return
        const longer = nextDelay(needed.current, element.currentTime - needed.current - line.start)
        if (longer === needed.current) return
        needed.current = longer
        delay.current.set(longer + MARGIN)
        usePrefs.setState({ syncDelay: longer })
      }
      heardAt.current = () => {
        // A recording is heard where its player stands.
        if (!track.live) return input === 'microphone' ? null : (element?.currentTime ?? null)
        const own = relay.current?.heard()
        if (own !== undefined) return own < 0 ? null : own
        if (!element || input === 'microphone') return null
        if (hold && picture) return element.currentTime
        return copying && delay.current?.seconds != null ? element.currentTime - delay.current.seconds : null
      }
      let using = writer
      const tooSlow = createWatch()
      const health = createHealth()
      let swapping = false
      /** Waited for before each piece: the model may be changing. */
      let ready: Promise<unknown> = Promise.resolve()
      /**
       * Changes to the next smaller model. The slow one is let go first: a phone has no room for both
       * on its graphics processor.
       */
      const lighten = (smaller: ModelId) => {
        if (swapping) return
        swapping = true
        const from = using
        const swap = (id: ModelId) => {
          engine.close()
          engine = createEngine()
          using = id
          return engine.load(MODELS[id].repo, (p) => !abort.signal.aborted && setProgress(p / 100))
        }
        setStatus(t('loadingModel'))
        ready = swap(smaller)
          .then(() => {
            if (abort.signal.aborted) return
            setStatus(t('lighter').replace('{from}', MODELS[from].label).replace('{to}', MODELS[smaller].label))
            // A model made lighter for translating is not kept as the choice.
            if (!translating) usePrefs.getState().setModel(smaller)
          })
          .catch(async (error) => {
            if (abort.signal.aborted) return
            console.warn('The smaller model could not be loaded:', error)
            await swap(from)
            setStatus(MODELS[from].label)
          })
          .finally(() => {
            swapping = false
            if (!abort.signal.aborted) setProgress(null)
          })
      }
      ranOut.current = () => {
        const smaller = smallerModel(using)
        if (!abort.signal.aborted && health.ranOut(Date.now()) && smaller) lighten(smaller)
      }
      const write = async (audio: Float32Array<ArrayBufferLike>) => {
        await ready
        if (abort.signal.aborted) return ''
        const from = performance.now()
        const text = await engine.recognize(audio, said, voices)
        const took = (performance.now() - from) / 1000
        health.wrote(took, audio.length / 16_000)
        const smaller = smallerModel(using)
        if (!abort.signal.aborted && tooSlow(took, audio.length / 16_000) && smaller) lighten(smaller)
        if (!translator) return text
        // Translated before the line is handed on: held or delayed sound waits for both.
        const heard = asHeard(text)
        const turns = turnsOf(heard.words ?? [])
        if (turns.length < 2) return { ...heard, translation: await translated(heard.text) }
        const translations = []
        for (const words of turns) translations.push(await translated(words.map((w) => w.text).join(' ')))
        return { ...heard, translations }
      }
      const run = (chunks: AsyncIterable<Chunk>, at: () => number | null) =>
        transcribe(track.live ? back.keep(chunks, input === 'microphone') : chunks, {
          recognize: write,
          position: at,
          signal: abort.signal,
          onLine: (line) => {
            keepPace(line)
            setLines((all) => addLine(all, line))
          },
          onUpTo: (seconds) => {
            upTo.current = seconds
            hold?.upTo(seconds)
            relay.current?.release(seconds)
          },
        })
      if (input === 'microphone') return await run(microphoneChunks(position, abort.signal), position)
      // The picture waits while the sound loaded ahead of it is written down.
      const early = synced && picture && element
        ? async () => {
            back.timedBy(true)
            copying = false
            const waiting = holdForText(element, abort.signal, wait)
            hold = waiting
            setTimed(true)
            const at = () => element.currentTime
            try {
              await run(feed!.chunks(element.currentTime, abort.signal), at)
            } catch (error) {
              setTimed(false)
              hold = null
              throw error
            } finally {
              waiting.done()
            }
          }
        : null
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
        if (synced && !track.live && element) hold = holdForText(element, abort.signal, wait)
        const chunks = streamChunks(track.url, position() ?? 0, abort.signal)
        const over = new AbortController()
        const end = () => over.abort()
        abort.signal.addEventListener('abort', end, { once: true })
        // Started without a press of a button, a browser may refuse the sound: then it is left alone.
        if (synced && track.live && element && output && output.state !== 'suspended') {
          relay.current = createRelay(output, element, over.signal, MARGIN, told('reading'))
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
      await withFallback((early ? [early, fromPlayer] : order).filter((a) => a !== null), () => abort.signal.aborted, () => setStatus(t('tapFallback')))
    } catch (error) {
      if (!abort.signal.aborted) {
        console.warn('Transcription failed:', error)
        setProgress(null)
        engine.close()
        translator?.close()
        setRunning(false)
        useKeepWriting.setState({ wanted: false })
        setStatus(t(input === 'microphone' ? 'micError' : 'transcribeError'))
      }
    }
  }

  // Written on the station left behind: it goes on here as soon as this one sounds.
  const resume = useRef(useKeepWriting.getState().wanted && track.live)
  const begin = useRef(start)
  useEffect(() => {
    begin.current = start
  })
  useEffect(() => {
    if (!resume.current || !sounding) return
    const timer = setTimeout(() => {
      resume.current = false
      void begin.current()
    })
    return () => clearTimeout(timer)
  }, [sounding])
  const toggle = () => {
    resume.current = false
    if (!running) return void start()
    useKeepWriting.setState({ wanted: false })
    stop.current()
  }
  const waiting = !running ? null : progress !== null ? status : held ? t('waitingText') : way === 'reading' && late === null ? t('waitingSound') : null

  const bar = useContext(ToolbarSlot)
  const label = running ? t('stopTranscript') : t('transcribe')

  const open = running || lines.length > 0
  const bare = !settings
  const study = useStudyClass()
  return (
    <div className={`transcript-card w-full${bare ? ' transcript-bare' : ''}${study ? ' transcript-study' : ''}`} {...(study && { role: 'dialog', 'aria-modal': true, 'aria-label': t('studyViewLabel') })}>
      <div className="transcript-controls">
        <div className="transcript-head">
          {/* In a player the button stands with those always at hand. */}
          {bar.element ? createPortal(
            <button type="button" className={`icon-action transcribe-button${running ? ' is-writing' : ''}`} aria-label={label} title={label} aria-pressed={running} onClick={() => {
              if (!running) bar.open()
              toggle()
            }}>
              <Icon name={running ? 'stopSave' : 'text'} />
            </button>,
            bar.element,
          ) : running && visible.length > 0 ? null : (
            <button className={running ? 'btn stop-button' : 'btn-primary start-button'} onClick={toggle}>
              <Icon name={running ? 'stopSave' : 'text'} size={18} />
              {label}
            </button>
          )}
          {bar.element && running && (
            <button type="button" className="btn stop-button" onClick={toggle}>
              <Icon name="stopSave" size={16} />
              {label}
            </button>
          )}
          {back.where && <button className="btn-primary" onClick={back.live}>{t('backToLive')}</button>}
          <SettingsToggle />
        </div>
        {running && (track.live || late !== null || lead !== null) && (
          <DelayNow late={late} lead={lead} picture={timed}>
            <Reserve read={reserve} onOut={() => ranOut.current()} />
          </DelayNow>
        )}
        {waiting && <Patience label={waiting} />}
        {running && way === 'copy' && first > 0 && <SoundStartsIn seconds={first} />}
        {running && way === 'reading' && late === null && <p role="status" className="hint">{t('waitingSound')}</p>}
        {held && <p role="status" className="hint">{t('waitingText')}</p>}
        {!bare && (
          <div className="transcript-settings">
            {/* They cannot be changed while writing: the room is better used by the text. */}
            {!running && (
              <div className="picks">
                <Pick label={t('model')} value={model} onChange={(v) => usePrefs.getState().setModel(v as ModelId)} options={Object.entries(MODELS).map(([id, m]) => [id, m.label])} />
                <Pick label={t('audioLanguage')} value={language} onChange={(v) => {
                  chosen.current = true
                  setLanguage(v)
                }} options={LANGUAGES} />
                <Pick label={t('translateTo')} value={into} onChange={(v) => usePrefs.setState({ translateTo: v })} options={[['', t('noTranslation')], ...LANGUAGES]} />
                {!track.live && !framed && <Pick label={t('transcriptMode')} value={mode} onChange={(v) => setMode(v as typeof mode)} options={[['live', t('modeLive')], ['full', t('modeFull')]]} />}
                {framed && <p className="hint">{t('framedMic')}</p>}
                {!framed && (track.live || mode === 'live') && <Pick label={t('audioInput')} value={input} onChange={(v) => setInput(v as typeof input)} options={[['player', t('inputPlayer')], ['stream', t('inputStream')], ['microphone', t('inputMic')]]} />}
              </div>
            )}
            {!running && syncable && (
              <label className="setting">
                <span>{t(picture ? 'syncPicture' : 'syncText')}</span>
                <input type="checkbox" className="switch" checked={sync} onChange={(e) => usePrefs.setState({ syncText: e.target.checked })} />
              </label>
            )}
            {open && (
              <label className="setting">
                <span>{t('followLast')}</span>
                <input type="checkbox" className="switch" checked={follow} onChange={(e) => usePrefs.setState({ followTranscript: e.target.checked })} />
              </label>
            )}
            {open && <TextZoom />}
            {lines.length > 0 && <button className="btn export-button" onClick={() => saveText(track.title, lines)}><Icon name="download" size={18} />{t('export')}</button>}
          </div>
        )}
        {untranslated && <p role="status" className="hint">{t('translationFailed')}</p>}
        {!running && !bare && into && <p className="hint">{t('translateNote')}</p>}
        <p role="status" className="model-line">{back.lost ? t('notKept') : status}</p>
      </div>
      {kept && !bare && (
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
          <span role="status">{t('savingBackground')}</span> <RecordingTimer recording={kept} />
        </p>
      )}
      {progress !== null && <div className="mt-2"><ProgressBar value={progress} label={status} /></div>}
      {visible.length > 0 && (
        <VocabularyBar list={list} lines={visible} language={language} track={track}>
          {running && <button type="button" className="btn stop-button" onClick={toggle}><Icon name="stopSave" size={16} />{t('stopTranscript')}</button>}
          <HideTranscript />
          <StudyViewButton />
        </VocabularyBar>
      )}
      {visible.length > 0 && !hidden && (
        <ol ref={list} aria-live="polite" aria-relevant="additions" className="transcript" style={zoomStyle(zoom)}>
          {visible.map((l, i) => (
            <li key={`${l.start}-${i}`} aria-current={i === current ? 'true' : undefined} className="flex gap-2">
              <button className="link shrink-0 self-start whitespace-nowrap" onClick={() => {
                // Going to a moment means reading on from there, not being taken back to the end.
                usePrefs.setState({ followTranscript: false })
                if (framed) return
                if (!track.live) return usePlayer.getState().play(track, Math.floor(l.start))
                carryOn.current?.()
                back.to(l.start)
              }}>{formatTime(l.start)}</button>
              <Spoken {...(dialogue && { before: dialogue.before[i], order: dialogue.order })} line={l} lang={language} word={spokenAt?.[0] === i ? spokenAt[1] : -1} ahead={!!spokenAt && i > spokenAt[0]} />
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
