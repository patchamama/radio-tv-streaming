import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const GESTURES = ['swipeLeft', 'swipeRight', 'doubleTap'] as const
export type Gesture = (typeof GESTURES)[number]

export const ACTIONS = ['none', 'section-next', 'section-prev', 'item-next', 'item-prev', 'play-pause', 'forward', 'back', 'random'] as const
export type Action = (typeof ACTIONS)[number]

/** What each gesture on the page does. */
export const useGestures = create<Record<Gesture, Action>>()(
  persist(() => ({ swipeLeft: 'section-next' as Action, swipeRight: 'section-prev' as Action, doubleTap: 'none' as Action }), { name: 'rg-gestures' }),
)
