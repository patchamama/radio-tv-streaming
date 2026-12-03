import { create } from 'zustand'

export interface Secrets {
  repo: string
  token: string
  youtubeKey?: string
}

/** Decrypted credentials live in memory only. */
export const useSecrets = create<{ secrets: Secrets | null; setSecrets: (s: Secrets | null) => void }>()((set) => ({
  secrets: null,
  setSecrets: (secrets) => set({ secrets }),
}))
