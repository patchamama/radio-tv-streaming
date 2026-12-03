import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Source } from '../types'

interface Subscriptions {
  /** Sources read from other repositories, by the id of the account that reads them. */
  repos: Record<string, Source[]>
  set: (id: string, sources: Source[]) => void
  drop: (id: string) => void
}

export const useSubscriptions = create<Subscriptions>()(
  persist(
    (set) => ({
      repos: {},
      set: (id, sources) => set((s) => ({ repos: { ...s.repos, [id]: sources } })),
      drop: (id) => set((s) => ({ repos: Object.fromEntries(Object.entries(s.repos).filter(([key]) => key !== id)) })),
    }),
    { name: 'rg-subscriptions' },
  ),
)
