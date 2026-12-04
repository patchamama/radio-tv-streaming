import { create } from 'zustand'
import { isNewer, publishedVersion } from './update'

interface Update {
  /** A later published version, when there is one. */
  next: string | null
  state: 'idle' | 'checking' | 'checked' | 'failed'
  check: () => Promise<void>
}

export const useUpdate = create<Update>()((set) => ({
  next: null,
  state: 'idle',
  check: async () => {
    set({ state: 'checking' })
    const version = await publishedVersion()
    // A failed check keeps what an earlier one found.
    set(version ? { next: isNewer(version, __APP_VERSION__) ? version : null, state: 'checked' } : { state: 'failed' })
  },
}))
