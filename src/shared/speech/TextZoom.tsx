import type { CSSProperties } from 'react'
import { usePrefs, useT } from '../i18n/prefs'

const SMALLEST = 0.8
const LARGEST = 3
const STEP = 0.2

/** Carries the chosen size to the lines of a transcript. */
export const zoomStyle = (zoom: number) => ({ '--zoom': zoom }) as CSSProperties

/** Larger or smaller letters for transcripts and subtitles. */
/** Compact, it leaves out its visible name: for rows with little room. */
export function TextZoom({ compact }: { compact?: boolean }) {
  const t = useT()
  const zoom = usePrefs((s) => s.textZoom)
  const change = (by: number) => usePrefs.setState({ textZoom: Math.round(Math.min(LARGEST, Math.max(SMALLEST, zoom + by)) * 10) / 10 })
  return (
    <span role="group" aria-label={t('textSize')} className="setting">
      {!compact && <span aria-hidden="true">{t('textSize')}</span>}
      <span className="stepper">
      <button type="button" aria-label={t('textSmaller')} title={t('textSmaller')} disabled={zoom <= SMALLEST} onClick={() => change(-STEP)}>A−</button>
      <output>{Math.round(zoom * 100)}%</output>
      <button type="button" aria-label={t('textLarger')} title={t('textLarger')} disabled={zoom >= LARGEST} onClick={() => change(STEP)}>A+</button>
      </span>
    </span>
  )
}
