export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const mm = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return s >= 3600 ? `${Math.floor(s / 3600)}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`
}

/** Time only for something from today; date and time otherwise. */
export function formatWhen(iso: string | undefined, lang: string, now = new Date()): string {
  const date = new Date(iso ?? '')
  if (Number.isNaN(date.getTime())) return ''
  const time = { hour: '2-digit', minute: '2-digit' } as const
  return date.toDateString() === now.toDateString()
    ? date.toLocaleTimeString(lang, time)
    : date.toLocaleString(lang, { day: 'numeric', month: 'short', year: 'numeric', ...time })
}
