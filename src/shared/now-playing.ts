import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { readText } from './feeds/read'
import { cleanText } from './text'
import type { NowPlaying } from './types'

export interface Slot { title: string; start: number; end: number }

interface ArdSlot { coreTitle?: string; title?: string; broadcastedOn: string; broadcastEnd: string }
interface ArdGuide { channels: { id: string; timeSlots: (ArdSlot | ArdSlot[])[] }[] }
interface OrfDay { broadcasts: { title: string; start: number; end: number }[] }

const ADDRESS: Record<NowPlaying['type'], (key: string) => string> = {
  ard: (key) => `https://programm-api.ard.de/program/api/program?channelIds=${key}`,
  orf: (key) => `https://audioapi.orf.at/${key}/api/json/current/broadcasts`,
  wdr: (key) => `https://www.wdr.de/radio/radiotext/streamtitle_${key}.txt`,
}

/** What a station says it is broadcasting. Only services that a browser may read are supported. */
export async function fetchSlots({ type, key }: NowPlaying): Promise<Slot[]> {
  if (!/^[a-z0-9-]+$/i.test(key) || !ADDRESS[type]) throw new Error('Unknown guide')
  const res = await fetch(ADDRESS[type](key))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  if (type === 'wdr') {
    // WDR writes it in Latin-1, not in UTF-8.
    const title = cleanText(await readText(res)).trim().slice(0, 200)
    return title ? [{ title, start: 0, end: Number.MAX_SAFE_INTEGER }] : []
  }
  if (type === 'orf') {
    return (JSON.parse(await readText(res)) as OrfDay[]).flatMap((d) => d.broadcasts).map(({ title, start, end }) => ({ title: cleanText(title), start, end }))
  }
  return (JSON.parse(await readText(res)) as ArdGuide).channels
    .filter((c) => c.id === key)
    .flatMap((c) => c.timeSlots.flat())
    .map((s) => ({ title: cleanText(s.coreTitle ?? s.title ?? ''), start: Date.parse(s.broadcastedOn), end: Date.parse(s.broadcastEnd) }))
}

export const currentOf = (slots: Slot[], now: number): Slot | null => slots.find((s) => s.start <= now && now < s.end) ?? null

export function useNowPlaying(guide: NowPlaying): Slot | null {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])
  const slots = useQuery({
    queryKey: ['now', guide.type, guide.key],
    queryFn: () => fetchSlots(guide),
    // A radio text changes with every item; a TV guide is a schedule for the whole day.
    refetchInterval: guide.type === 'wdr' ? 60_000 : 15 * 60_000,
    staleTime: 30_000,
    retry: false,
  })
  return currentOf(slots.data ?? [], now)
}
