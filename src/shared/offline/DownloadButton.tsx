import { useEffect, useState } from 'react'
import { useT } from '../i18n/prefs'
import type { Track } from '../types'
import { download, isDownloaded, removeDownload } from './downloads'

type State = 'none' | 'busy' | 'saved' | 'failed'

export function DownloadButton({ track }: { track: Track }) {
  const t = useT()
  const [state, setState] = useState<State>('none')
  useEffect(() => {
    void isDownloaded(track.url).then((yes) => yes && setState('saved'))
  }, [track.url])
  const toggle = async () => {
    if (state === 'saved') {
      await removeDownload(track.url)
      return setState('none')
    }
    setState('busy')
    await download(track.url).then(() => setState('saved'), () => setState('failed'))
  }
  const key = { none: 'download', busy: 'downloading', saved: 'removeDownload', failed: 'downloadFailed' } as const
  return (
    <button className="btn" disabled={state === 'busy'} aria-label={`${t(key[state])}: ${track.title}`} onClick={() => void toggle()}>
      {t(key[state])}
    </button>
  )
}
