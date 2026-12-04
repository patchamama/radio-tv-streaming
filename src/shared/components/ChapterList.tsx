import { formatTime } from '../format'
import { useT } from '../i18n/prefs'
import type { Chapter } from '../types'

/** The times can be chosen to play the video from there. */
export function ChapterList({ id, chapters, current, onChoose }: { id: string; chapters: Chapter[]; current: number | null; onChoose: (time: number) => void }) {
  const t = useT()
  return (
    <ol id={id} aria-label={t('index')} className="mt-2 max-h-56 overflow-y-auto rounded border border-slate-300 text-sm dark:border-slate-600">
      {chapters.map((c) => (
        <li key={c.time}>
          <button type="button" aria-current={c.time === current || undefined} className="flex w-full cursor-pointer gap-3 px-3 py-1.5 text-left hover:bg-slate-200 aria-[current=true]:bg-accent aria-[current=true]:text-white dark:hover:bg-slate-700" onClick={() => onChoose(c.time)}>
            <span className="shrink-0 font-mono tabular-nums">{formatTime(c.time)}</span> <span>{c.title}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}
