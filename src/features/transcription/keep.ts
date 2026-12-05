import { create } from 'zustand'

/** What was chosen when writing started, so that it goes on the same way on the next station. */
export const useKeepWriting = create<{ wanted: boolean; language: string; input: 'player' | 'stream' | 'microphone' }>(() => ({ wanted: false, language: 'de', input: 'player' }))
