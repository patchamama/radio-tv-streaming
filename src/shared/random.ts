import { useEffect, useRef } from 'react'
import { create } from 'zustand'

export function randomOf<T extends { id: string }>(list: T[], current?: string, random = Math.random): T | undefined {
  const others = list.filter((x) => x.id !== current)
  const pool = others.length ? others : list
  return pool[Math.floor(random() * pool.length)]
}

/** The random button lives next to the sections; the open page says what it chooses from. */
export const useRandom = create<{ pick: (() => void) | null }>()(() => ({ pick: null }))

export function useRandomPick<T extends { id: string }>(candidates: T[], onPick: (chosen: T) => void) {
  const latest = useRef({ candidates, onPick, last: undefined as string | undefined })
  useEffect(() => {
    latest.current.candidates = candidates
    latest.current.onPick = onPick
  })
  const available = candidates.length > 0
  useEffect(() => {
    if (!available) return
    useRandom.setState({
      pick: () => {
        const { candidates, onPick, last } = latest.current
        const chosen = randomOf(candidates, last)
        if (!chosen) return
        latest.current.last = chosen.id
        onPick(chosen)
      },
    })
    return () => useRandom.setState({ pick: null })
  }, [available])
}
