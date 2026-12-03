import { useState } from 'react'
import { usePrefs } from '../i18n/prefs'
import type { SourceFilter } from './filter'

/** Filters of a section. The language of the sources is shared by the whole app and remembered. */
export function useSourceFilter(): [SourceFilter, (next: SourceFilter) => void] {
  const edition = usePrefs((s) => s.edition)
  const [local, setLocal] = useState<SourceFilter>({})
  const update = ({ edition: next, ...rest }: SourceFilter) => {
    usePrefs.setState({ edition: next ?? '' })
    setLocal(rest)
  }
  return [{ ...local, edition }, update]
}
