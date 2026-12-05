import { useMemo } from 'react'
import { usePrefs } from '../i18n/prefs'
import type { Line } from './session'
import { voicesBefore } from './speakers'

/** Null unless several voices are in the transcript and telling them apart is wanted. */
export function useDialogue(lines: Line[]) {
  const wanted = usePrefs((s) => s.speakers)
  return useMemo(() => (wanted ? voicesBefore(lines) : null), [wanted, lines])
}
