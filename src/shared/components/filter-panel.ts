import { create } from 'zustand'

/** Filters stay folded until the filter icon next to the sections is pressed. */
export const useFilterPanel = create<{ open: boolean; toggle: () => void }>()((set) => ({
  open: false,
  toggle: () => set((s) => ({ open: !s.open })),
}))
