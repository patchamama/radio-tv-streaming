import { useEffect, useState } from 'react'
import { Icon } from '../components/Icon'
import { useT } from '../i18n/prefs'
import { RecordActions } from '../recording/RecordActions'
import type { Track } from '../types'
import { isDownloaded } from './downloads'
import { canDownload, isPinned, useSaved } from './saved'

/** What a card can keep of its track: the file for listening without internet, and its sound with the text. */
export function DownloadButton({ track }: { track: Track }) {
  return (
    <>
      <FileButton track={track} />
      <RecordActions track={track} />
    </>
  )
}

/** Keeps a file for listening without internet. Shown only for what can be kept. */
function FileButton({ track }: { track: Track }) {
  const t = useT()
  const record = useSaved((s) => s.items[track.url])
  const listed = !!record
  const [found, setFound] = useState(false)
  const saving = useSaved((s) => !!s.saving[track.url])
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  useEffect(() => {
    void isDownloaded(track.url).then(setFound, () => {})
  }, [track.url, listed])
  if (!canDownload(track)) return null
  // A copy made by playing it can still be pinned, so it stays.
  const temporary = !!record && !isPinned(record)
  const saved = !temporary && (listed || found)
  const busy = saving || state === 'busy'
  const toggle = async () => {
    if (temporary) return useSaved.getState().pin(track.url)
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
  const text = t(busy ? 'downloading' : state === 'failed' ? 'downloadFailed' : saved ? 'removeDownload' : temporary ? 'keepOffline' : 'download')
  return (
    <button type="button" className={`icon-action${saved ? ' is-saved' : ''}${busy ? ' is-busy' : ''}${state === 'failed' ? ' is-failed' : ''}`} disabled={busy} aria-busy={busy} aria-label={`${text}: ${track.title}`} title={text} onClick={() => void toggle()}>
      {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name={state === 'failed' ? 'failed' : saved ? 'saved' : temporary ? 'pin' : 'download'} />}
    </button>
  )
}
