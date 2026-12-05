import { createContext } from 'react'

/** The row of buttons that are always at hand: what plays below may put one of its own there. */
export const ToolbarSlot = createContext<{ element: HTMLElement | null; open: () => void }>({ element: null, open: () => {} })
