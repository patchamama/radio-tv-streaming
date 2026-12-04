import { useState } from 'react'
import { Icon } from '../../shared/components/Icon'
import { PlayButton } from '../../shared/components/PlayButton'
import { useT } from '../../shared/i18n/prefs'
import { songTrack, useMusic } from '../../shared/music/store'
import { usePlayer } from '../../shared/player/store'

/** Music kept on the device: files or a folder are opened here and play like any other source. */
export function MyMusicCard() {
  const t = useT()
  const { songs, add, remove } = useMusic()
  const [state, setState] = useState<'' | 'busy' | 'failed' | 'none'>('')
  // Folded while there is no music, unless the person decides otherwise.
  const [chosen, setChosen] = useState<boolean | null>(null)
  const unfolded = chosen ?? songs.length > 0
  const open = async (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])]
    // The same choice made again must count too.
    input.value = ''
    if (!files.length) return
    setState('busy')
    try {
      const { songs: opened, failed } = await add(files)
      setState(failed ? 'failed' : opened.length ? '' : 'none')
      if (opened.length) usePlayer.getState().play(songTrack(opened[0]))
    } catch {
      setState('failed')
    }
  }
  const picker = (text: string, folder: boolean) => (
    <label className="btn cursor-pointer">
      {text}
      <input type="file" multiple className="sr-only" accept={folder ? undefined : 'audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac'} {...(folder ? { webkitdirectory: '' } : {})} onChange={(e) => void open(e.target)} />
    </label>
  )
  return (
    <section className="card mt-3" aria-label={t('myMusic')}>
      <details open={unfolded}>
        <summary
          className="cursor-pointer font-semibold"
          onClick={(e) => {
            e.preventDefault()
            setChosen(!unfolded)
          }}
        >
          {t('myMusic')}{songs.length > 0 && ` (${songs.length})`}
        </summary>
        <div className="mt-2 flex flex-wrap gap-2">
          {picker(t('openMusicFiles'), false)}
          {picker(t('openMusicFolder'), true)}
        </div>
        <p className="mt-1 text-sm opacity-70">{t('myMusicHelp')}</p>
        {state && <p role="status" className="mt-1 text-sm font-semibold">{t(state === 'busy' ? 'musicCopying' : state === 'none' ? 'musicNone' : 'musicFull')}</p>}
        {songs.length > 0 && (
          <ul aria-label={t('songs')} className="mt-2 max-h-72 space-y-2 overflow-y-auto">
            {songs.map((song) => {
              const track = songTrack(song)
              return (
                <li key={song.id} className="flex items-center gap-2">
                  <PlayButton label={`${t('play')} ${song.name}`} name={song.name} url={track.url} onClick={() => usePlayer.getState().play(track)} />
                  <span className="min-w-0 flex-1 truncate">{song.name}{song.folder && <span className="text-sm opacity-60"> — {song.folder}</span>}</span>
                  <button type="button" className="icon-action" aria-label={`${t('removeSong')}: ${song.name}`} title={t('removeSong')} onClick={() => void remove(song.id)}>
                    <Icon name="trash" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </details>
    </section>
  )
}
