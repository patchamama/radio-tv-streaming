import { useState, type FormEvent } from 'react'
import { formatTime } from '../format'
import { useT } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import type { Track } from '../types'
import { useLibrary } from './store'

export function BookmarkForm({ track }: { track: Track }) {
  const t = useT()
  const time = usePlayer((s) => s.time)
  const add = useLibrary((s) => s.addBookmark)
  const [note, setNote] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    add(track, usePlayer.getState().time, note.trim())
    setNote('')
  }
  return (
    <form onSubmit={submit} className="flex w-full gap-2">
      <input className="field flex-1" aria-label={t('note')} placeholder={t('note')} value={note} onChange={(e) => setNote(e.target.value)} />
      <button className="btn">{t('mark')} {formatTime(time)}</button>
    </form>
  )
}
