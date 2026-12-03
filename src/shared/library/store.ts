import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Source, Track } from '../types'
import type { Collection, Stamped } from './merge'

export interface Favorite extends Stamped { track: Track }
export interface Bookmark extends Stamped { track: Track; time: number; note: string }
export type CustomSource = Source & Stamped

export interface LibraryData {
  favorites: Collection<Favorite>
  bookmarks: Collection<Bookmark>
  sources: Collection<CustomSource>
}

interface LibraryState extends LibraryData {
  toggleFavorite: (track: Track) => void
  addBookmark: (track: Track, time: number, note: string) => string
  editBookmark: (id: string, note: string) => void
  addSource: (source: Omit<Source, 'id'>) => void
  remove: (name: keyof LibraryData, id: string) => void
  absorb: (data: Partial<LibraryData>) => void
}

export const alive = <T extends Stamped>(c: Collection<T>) =>
  Object.values(c).filter((r) => !r.deleted).sort((a, b) => b.updatedAt - a.updatedAt)

export const useLibrary = create<LibraryState>()(
  persist(
    (set, get) => ({
      favorites: {},
      bookmarks: {},
      sources: {},
      toggleFavorite: (track) => {
        const current = get().favorites[track.id]
        const next = { id: track.id, track, updatedAt: Date.now(), deleted: !!current && !current.deleted }
        set({ favorites: { ...get().favorites, [track.id]: next } })
      },
      addBookmark: (track, time, note) => {
        const id = crypto.randomUUID()
        set({ bookmarks: { ...get().bookmarks, [id]: { id, track, time, note, updatedAt: Date.now() } } })
        return id
      },
      editBookmark: (id, note) => {
        const current = get().bookmarks[id]
        if (current) set({ bookmarks: { ...get().bookmarks, [id]: { ...current, note, updatedAt: Date.now() } } })
      },
      addSource: (source) => {
        const id = `custom-${crypto.randomUUID()}`
        set({ sources: { ...get().sources, [id]: { ...source, id, updatedAt: Date.now() } } })
      },
      remove: (name, id) => {
        const current = get()[name][id]
        if (current) set({ [name]: { ...get()[name], [id]: { ...current, deleted: true, updatedAt: Date.now() } } })
      },
      absorb: (data) => set(data),
    }),
    { name: 'rg-library' },
  ),
)
