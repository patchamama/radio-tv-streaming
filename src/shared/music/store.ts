import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Track } from '../types'
import { MUSIC_ADDRESS, MUSIC_CACHE } from './local'

export interface Song {
  id: string
  name: string
  folder?: string
  size: number
}

const AUDIO = /\.(mp3|m4a|m4b|aac|ogg|oga|opus|wav|flac)$/i

export const songTrack = (song: Song): Track => ({ id: `local:${song.id}`, title: song.name, subtitle: song.folder, url: MUSIC_ADDRESS + song.id, live: false })

const pathOf = (file: File) => file.webkitRelativePath || file.name

function describe(file: File): Omit<Song, 'id'> {
  const parts = pathOf(file).split('/')
  return { name: file.name.replace(/\.[^.]+$/, ''), folder: parts.length > 1 ? parts.slice(0, -1).join('/') : undefined, size: file.size }
}

const same = (a: Omit<Song, 'id'>, b: Omit<Song, 'id'>) => a.name === b.name && a.folder === b.folder && a.size === b.size

interface MusicState {
  songs: Song[]
  /** Copies the audio files into the app. Says which are now there, in order, and how many did not fit. */
  add: (files: File[]) => Promise<{ songs: Song[]; failed: number }>
  remove: (id: string) => Promise<void>
}

export const useMusic = create<MusicState>()(
  persist(
    (set, get) => ({
      songs: [],
      add: async (files) => {
        const audio = files
          .filter((f) => f.type.startsWith('audio/') || AUDIO.test(f.name))
          .sort((a, b) => pathOf(a).localeCompare(pathOf(b), undefined, { numeric: true }))
        if (!audio.length) return { songs: [], failed: 0 }
        if (typeof caches === 'undefined') throw new Error('Storage is not available')
        const cache = await caches.open(MUSIC_CACHE)
        const songs: Song[] = []
        let failed = 0
        for (const file of audio) {
          const about = describe(file)
          const known = get().songs.find((s) => same(s, about))
          if (known) {
            songs.push(known)
            continue
          }
          const song = { id: crypto.randomUUID(), ...about }
          try {
            await cache.put(MUSIC_ADDRESS + song.id, new Response(file, { headers: { 'content-type': file.type || 'audio/mpeg' } }))
          } catch {
            // Usually a full device; smaller files may still fit.
            failed++
            continue
          }
          songs.push(song)
          set((s) => ({ songs: [...s.songs, song] }))
        }
        // Asks the browser not to clear the copies when it needs room.
        await navigator.storage?.persist?.()
        return { songs, failed }
      },
      remove: async (id) => {
        if (typeof caches !== 'undefined') await (await caches.open(MUSIC_CACHE)).delete(MUSIC_ADDRESS + id)
        set((s) => ({ songs: s.songs.filter((o) => o.id !== id) }))
      },
    }),
    { name: 'rg-music', partialize: (s) => ({ songs: s.songs }) },
  ),
)
