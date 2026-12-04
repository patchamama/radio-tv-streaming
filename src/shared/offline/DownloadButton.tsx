import { useEffect, useState } from 'react'
import { Icon } from '../components/Icon'
import { useT } from '../i18n/prefs'
import type { Track } from '../types'
import { isDownloaded } from './downloads'
import { canDownload, useSaved } from './saved'

/** Keeps a file for listening without internet. Shown only for what can be kept. */
export function DownloadButton({ track }: { track: Track }) {
  const t = useT()
  const listed = useSaved((s) => !!s.items[track.url])
  const [found, setFound] = useState(false)
  const saving = useSaved((s) => !!s.saving[track.url])
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  useEffect(() => {
    void isDownloaded(track.url).then(setFound, () => {})
  }, [track.url])
  if (!canDownload(track)) return null
  const saved = listed || found
  const busy = saving || state === 'busy'
  const toggle = async () => {
    setState('busy')
    try {
      const { save, drop } = useSaved.getState()
      await (saved ? drop(track.url) : save(track))
      setFound(false)
      setState('idle')
    } catch {
      setState('failed')
    }
  }
  const text = t(busy ? 'downloading' : state === 'failed' ? 'downloadFailed' : saved ? 'removeDownload' : 'download')
  return (
    <button type="button" className={`icon-action${saved ? ' is-saved' : ''}${busy ? ' is-busy' : ''}${state === 'failed' ? ' is-failed' : ''}`} disabled={busy} aria-busy={busy} aria-label={`${text}: ${track.title}`} title={text} onClick={() => void toggle()}>
      {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name={state === 'failed' ? 'failed' : saved ? 'saved' : 'download'} />}
    </button>
  )
}
