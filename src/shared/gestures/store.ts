import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const GESTURES = ['swipeLeft', 'swipeRight', 'doubleTap'] as const
export type Gesture = (typeof GESTURES)[number]

export const ACTIONS = ['none', 'section-next', 'section-prev', 'channel-next', 'item-next', 'item-prev', 'play-pause', 'forward', 'back', 'random'] as const
export type Action = (typeof ACTIONS)[number]

/** What each gesture on the page does. */
export const useGestures = create<Record<Gesture, Action>>()(
  persist(() => ({ swipeLeft: 'section-next' as Action, swipeRight: 'section-prev' as Action, doubleTap: 'channel-next' as Action }), {
    name: 'rg-gestures',
    version: 1,
    // The double tap used to do nothing unless chosen.
    migrate: (stored, version) => {
      const chosen = { ...(stored as Record<Gesture, Action>) }
      if (version < 1 && chosen.doubleTap === 'none') chosen.doubleTap = 'channel-next'
      return chosen
    },
  }),
)
