import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { MODELS } from '../../shared/models'
import { usePlayer } from '../../shared/player/store'
import type { Track } from '../../shared/types'
import { createEngine } from './engine'
import { transcribe, type Line } from './session'
import { microphoneChunks, streamChunks } from './sources'

const LANGUAGES = ['de', 'en', 'es']

export function TranscriptPanel({ track }: { track: Track }) {
  const t = useT()
  const model = usePrefs((s) => s.model)
  const [language, setLanguage] = useState('de')
  const [input, setInput] = useState<'stream' | 'microphone'>('stream')
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState('')
  const [lines, setLines] = useState<Line[]>([])
  const stop = useRef<() => void>(() => {})
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => () => stop.current(), [])
  useEffect(() => {
    list.current?.scrollTo?.({ top: list.current.scrollHeight })
  }, [lines])

  const start = async () => {
    const abort = new AbortController()
    const engine = createEngine()
    stop.current = () => {
      abort.abort()
      engine.close()
      setRunning(false)
      setStatus('')
    }
    const position = () => (track.live ? null : usePlayer.getState().time)
    setRunning(true)
    setLines([])
    try {
      setStatus(t('loadingModel'))
      const device = await engine.load(MODELS[model].repo, (p) => setStatus(`${t('loadingModel')} ${p}%`))
      if (abort.signal.aborted) return
      setStatus(`${MODELS[model].label} — ${device === 'webgpu' ? 'GPU' : 'CPU'}`)
      const chunks = input === 'stream' ? streamChunks(track.url, position() ?? 0, abort.signal) : microphoneChunks(position, abort.signal)
      await transcribe(chunks, {
        recognize: (audio) => engine.recognize(audio, language),
        position,
        signal: abort.signal,
        onLine: (line) => setLines((all) => [...all, line]),
      })
    } catch {
      if (!abort.signal.aborted) {
        engine.close()
        setRunning(false)
        setStatus(t(input === 'stream' ? 'transcribeError' : 'micError'))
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
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn" onClick={() => (running ? stop.current() : void start())}>{running ? t('stopTranscript') : t('transcribe')}</button>
        <select className="field" aria-label={t('audioLanguage')} value={language} disabled={running} onChange={(e) => setLanguage(e.target.value)}>
          {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
        </select>
        <select className="field" aria-label={t('audioInput')} value={input} disabled={running} onChange={(e) => setInput(e.target.value as typeof input)}>
          <option value="stream">{t('inputStream')}</option>
          <option value="microphone">{t('inputMic')}</option>
        </select>
        {lines.length > 0 && <button className="btn" onClick={save}>{t('export')}</button>}
        <p role="status" className="text-sm opacity-70">{status}</p>
      </div>
      {lines.length > 0 && (
        <ol ref={list} aria-live="polite" className="mt-2 max-h-40 space-y-1 overflow-y-auto text-sm">
          {lines.map((l) => (
            <li key={l.start} className="flex gap-2">
              {track.live ? <span className="opacity-70">{formatTime(l.start)}</span> : (
                <button className="link" onClick={() => usePlayer.getState().play(track, Math.floor(l.start))}>{formatTime(l.start)}</button>
              )}
              <span lang={language}>{l.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
