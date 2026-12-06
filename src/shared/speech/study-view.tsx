import { useEffect } from 'react'
import { create } from 'zustand'
import { Icon } from '../components/Icon'
import { useT } from '../i18n/prefs'

/** The transcript taken to the whole screen, to follow it with nothing else in the way. The text keeps being written meanwhile. */
export const useStudyView = create<{ on: boolean }>(() => ({ on: false }))

/** The class of the card of a transcript, and Escape to leave the view. */
export function useStudyClass() {
  const on = useStudyView((s) => s.on)
  useEffect(() => {
    if (!on) return
    const leave = (e: KeyboardEvent) => e.key === 'Escape' && useStudyView.setState({ on: false })
    window.addEventListener('keydown', leave)
    // A view over the page: whatever was on the page does not scroll behind it.
    document.documentElement.classList.add('study-open')
    return () => {
      window.removeEventListener('keydown', leave)
      document.documentElement.classList.remove('study-open')
    }
  }, [on])
  return on
}

export function StudyViewButton() {
  const t = useT()
  const on = useStudyView((s) => s.on)
  return (
    <button type="button" className="btn" aria-pressed={on} onClick={() => useStudyView.setState({ on: !on })}>
      <Icon name={on ? 'fold' : 'expand'} size={16} />
      {t(on ? 'closeStudyView' : 'studyView')}
    </button>
  )
}
