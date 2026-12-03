import type { ArchiveFile } from '../archive'
import { usePlayer } from '../player/store'

export function FileList({ id, title, link, files }: { id: string; title: string; link?: string; files: ArchiveFile[] }) {
  const play = usePlayer((s) => s.play)
  return (
    <ol className="mt-2 max-h-72 space-y-1 overflow-auto">
      {files.map((f) => (
        <li key={f.url}>
          <button className="btn w-full text-left" onClick={() => play({ id: `${id}:${f.url}`, title: f.title, subtitle: title, url: f.url, video: f.video, live: false, link })}>
            ▶ {f.title}
          </button>
        </li>
      ))}
    </ol>
  )
}
