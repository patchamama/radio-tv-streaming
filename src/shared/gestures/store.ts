import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const GESTURES = ['swipeLeft', 'swipeRight', 'doubleTap'] as const
export type Gesture = (typeof GESTURES)[number]

export const ACTIONS = ['none', 'section-next', 'section-prev', 'channel-play', 'channel-next', 'item-next', 'item-prev', 'play-pause', 'forward', 'back', 'random'] as const
export type Action = (typeof ACTIONS)[number]

/** What each gesture on the page does. */
export const useGestures = create<Record<Gesture, Action>>()(
  persist(() => ({ swipeLeft: 'section-next' as Action, swipeRight: 'section-prev' as Action, doubleTap: 'channel-play' as Action }), {
    name: 'rg-gestures',
    version: 2,
    // Earlier defaults of the double tap (nothing, then showing the next entry) follow the current one.
    migrate: (stored, version) => {
      const chosen = { ...(stored as Record<Gesture, Action>) }
      if ((version < 1 && chosen.doubleTap === 'none') || (version === 1 && chosen.doubleTap === 'channel-next')) chosen.doubleTap = 'channel-play'
      return chosen
    },
  }),
)
