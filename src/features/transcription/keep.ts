import { create } from 'zustand'

/** Whether writing goes on at the next station, and from which input it was reading. */
export const useKeepWriting = create<{ wanted: boolean; input: 'player' | 'stream' | 'microphone' }>(() => ({ wanted: false, input: 'player' }))
