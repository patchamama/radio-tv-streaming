import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Source } from '../types'

export type HiddenChannel = Pick<Source, 'name' | 'kind' | 'edition'>

interface State {
  /** Channels not wanted on this device, by id. Their name is kept to bring them back by. */
  channels: Record<string, HiddenChannel>
  hide: (source: Source) => void
  show: (id: string) => void
  showAll: () => void
}

export const useHidden = create<State>()(
  persist(
    (set) => ({
      channels: {},
      hide: ({ id, name, kind, edition }) => set((s) => ({ channels: { ...s.channels, [id]: { name, kind, edition } } })),
      show: (id) => set((s) => ({ channels: Object.fromEntries(Object.entries(s.channels).filter(([key]) => key !== id)) })),
      showAll: () => set({ channels: {} }),
    }),
    { name: 'rg-hidden' },
  ),
)
