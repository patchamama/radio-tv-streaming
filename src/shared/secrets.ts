import { create } from 'zustand'
import { decrypt, encrypt, type Sealed } from './vault/crypto'

export const PLATFORMS = {
  github: ['repo', 'token'],
  youtube: ['key'],
  podcastindex: ['key', 'secret'],
  spotify: ['clientId'],
  giphy: ['key'],
  openai: ['key'],
  anthropic: ['key'],
  compatible: ['key'],
} as const
export type Platform = keyof typeof PLATFORMS

export interface Account {
  id: string
  platform: Platform
  label: string
  fields: Record<string, string>
}

export const VAULT_STORAGE = 'rg-vault'
const STORAGE = VAULT_STORAGE

interface SecretsState {
  /** null while locked. Decrypted credentials live in memory only. */
  accounts: Account[] | null
  password: string
  unlock: (password: string) => Promise<void>
  save: (accounts: Account[]) => Promise<void>
  lock: () => void
  forget: () => void
}

export const hasVault = () => localStorage.getItem(STORAGE) !== null

export const useSecrets = create<SecretsState>()((set, get) => ({
  accounts: null,
  password: '',
  unlock: async (password) => {
    const stored = localStorage.getItem(STORAGE)
    const accounts = stored ? await decrypt<Account[]>(JSON.parse(stored) as Sealed, password) : []
    set({ accounts, password })
    if (!stored) await get().save([])
  },
  save: async (accounts) => {
    localStorage.setItem(STORAGE, JSON.stringify(await encrypt(accounts, get().password)))
    set({ accounts })
  },
  lock: () => set({ accounts: null, password: '' }),
  forget: () => {
    localStorage.removeItem(STORAGE)
    set({ accounts: null, password: '' })
  },
}))
