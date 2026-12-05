import type { CSSProperties } from 'react'
import { usePrefs, useT } from '../i18n/prefs'

const SMALLEST = 0.8
const LARGEST = 3
const STEP = 0.2

/** Carries the chosen size to the lines of a transcript. */
export const zoomStyle = (zoom: number) => ({ '--zoom': zoom }) as CSSProperties

/** Larger or smaller letters for transcripts and subtitles. */
export function TextZoom() {
  const t = useT()
  const zoom = usePrefs((s) => s.textZoom)
  const change = (by: number) => usePrefs.setState({ textZoom: Math.round(Math.min(LARGEST, Math.max(SMALLEST, zoom + by)) * 10) / 10 })
  return (
    <span role="group" aria-label={t('textSize')} className="inline-flex items-center gap-1">
      <button type="button" className="btn" aria-label={t('textSmaller')} title={t('textSmaller')} disabled={zoom <= SMALLEST} onClick={() => change(-STEP)}>A−</button>
      <span className="w-12 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
      <button type="button" className="btn" aria-label={t('textLarger')} title={t('textLarger')} disabled={zoom >= LARGEST} onClick={() => change(STEP)}>A+</button>
    </span>
  )
}
