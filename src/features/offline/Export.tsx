import { useState } from 'react'
import { Icon } from '../../shared/components/Icon'
import { useT } from '../../shared/i18n/prefs'
import { getLines, recordedSound } from '../../shared/recording/files'
import type { Recording } from '../../shared/recording/store'
import { saveFile } from '../../shared/save-file'
import { ProgressBar } from '../../shared/speech/ProgressBar'
import { fileName, highlightSrt, soundExtension, srt } from '../../shared/subtitles'

/** What a kept recording can be taken away as. */
export function Export({ recording: r }: { recording: Recording }) {
  const t = useT()
  const [video, setVideo] = useState<number | null>(null)
  const [problem, setProblem] = useState<'videoFailed' | 'noTextYet' | 'exportFailed' | null>(null)
  const name = fileName(r.track.title, r.at)

  const sound = async () => {
    const blob = await recordedSound(r.id, r.type, r.starts.length)
    if (!blob) throw new Error('Nothing is kept')
    return blob
  }
  const attempt = (work: () => Promise<void>, failure: 'videoFailed' | 'exportFailed' = 'exportFailed') => () => {
    setProblem(null)
    void work().catch((error) => {
      console.warn('Download failed:', error)
      setProblem(failure)
    })
  }
  const text = (ending: string, form: typeof srt) =>
    attempt(async () => {
      const lines = await getLines(r.id)
      if (!lines.length) return setProblem('noTextYet')
      saveFile(`${name}${ending}`, new Blob([`\uFEFF${form(lines)}`], { type: 'application/x-subrip;charset=utf-8' }))
    })

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={attempt(async () => saveFile(`${name}.${soundExtension(r.type)}`, await sound()))}>{t('downloadAudioFile')}</button>
        <button type="button" className="btn" onClick={text('.srt', srt)}>{t('downloadSrt')}</button>
        <button type="button" className="btn" onClick={text('.highlight.srt', highlightSrt)}>{t('downloadHighlight')}</button>
        <button type="button" className="btn inline-flex items-center gap-2" disabled={video !== null} onClick={attempt(async () => {
          setVideo(0)
          try {
            // Loaded only when asked for: it is large.
            const { makeVideo } = await import('./video')
            saveFile(`${name}.mp4`, await makeVideo(await sound(), r.track, setVideo))
          } finally {
            setVideo(null)
          }
        }, 'videoFailed')}>
          <Icon name="download" size={18} />{t('downloadVideo')}
        </button>
      </div>
      {video !== null && <div className="mt-2"><ProgressBar value={video} label={t('makingVideo')} /></div>}
      {problem && <p role="status" className="hint">{t(problem)}</p>}
      <p className="hint">{t('downloadNote')}</p>
    </div>
  )
}
