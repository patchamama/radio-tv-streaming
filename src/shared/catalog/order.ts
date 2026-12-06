import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useLibrary } from '../library/store'
import type { Source } from '../types'

interface Order {
  /** The sources the reader has put in order, first to last. Those not listed keep the order of the catalog, after them. */
  ids: string[]
  /** Shows the buttons that move the cards. */
  moving: boolean
  setMoving: (moving: boolean) => void
  /** Puts `id` before or after its neighbour of `group`, the cards on screen that are in the same part of the list. */
  move: (id: string, by: -1 | 1, group: string[]) => void
}

export const useOrder = create<Order>()(
  persist(
    (set, get) => ({
      ids: [],
      moving: false,
      setMoving: (moving) => set({ moving }),
      move: (id, by, group) => {
        const at = group.indexOf(id)
        const other = group[at + by]
        if (at < 0 || other === undefined) return
        // The order of the group on screen is written in full, then the two swap places.
        const shown = [...group]
        shown[at] = other
        shown[at + by] = id
        set({ ids: [...shown, ...get().ids.filter((x) => !group.includes(x))] })
      },
    }),
    { name: 'rg-order' },
  ),
)

/** Favourites go first; then the order the reader chose; then the catalog's own. */
export function arrange(sources: Source[], favourites: Set<string>, ids: string[]): Source[] {
  const place = (s: Source) => {
    const at = ids.indexOf(s.id)
    return at < 0 ? Number.MAX_SAFE_INTEGER : at
  }
  return sources
    .map((s, i) => ({ s, i }))
    .sort((a, b) => Number(favourites.has(b.s.id)) - Number(favourites.has(a.s.id)) || place(a.s) - place(b.s) || a.i - b.i)
    .map(({ s }) => s)
}

/** The sources in the order they are shown, and how each can be moved. */
export function useArranged(sources: Source[]) {
  const favorites = useLibrary((s) => s.favorites)
  const ids = useOrder((s) => s.ids)
  const moving = useOrder((s) => s.moving)
  const loved = new Set(Object.values(favorites).filter((f) => !f.deleted).map((f) => f.id))
  const list = arrange(sources, loved, ids)
  /** What a card needs to move: only within its own part of the list, favourites or not. */
  const mover = (id: string) => {
    const part = list.filter((s) => loved.has(s.id) === loved.has(id)).map((s) => s.id)
    const at = part.indexOf(id)
    return moving ? { earlier: at > 0 ? () => useOrder.getState().move(id, -1, part) : undefined, later: at < part.length - 1 ? () => useOrder.getState().move(id, 1, part) : undefined } : undefined
  }
  return { list, mover, moving }
}
