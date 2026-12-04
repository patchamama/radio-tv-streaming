import type { ArchiveFile } from '../archive'
import { DownloadButton } from '../offline/DownloadButton'
import { usePlayer } from '../player/store'

export function FileList({ id, title, link, files }: { id: string; title: string; link?: string; files: ArchiveFile[] }) {
  const play = usePlayer((s) => s.play)
  return (
    <ol className="mt-2 max-h-72 space-y-1 overflow-auto">
      {files.map((f) => {
        const track = { id: `${id}:${f.url}`, title: f.title, subtitle: title, url: f.url, video: f.video, live: false, link }
        return (
          <li key={f.url} className="flex items-center gap-2">
            <button className="btn min-w-0 flex-1 text-left" onClick={() => play(track)}>
              ▶ {f.title}
            </button>
            <DownloadButton track={track} />
          </li>
        )
      })}
    </ol>
  )
}
