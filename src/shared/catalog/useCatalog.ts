import { useQuery } from '@tanstack/react-query'
import { useLibrary } from '../library/store'
import { mergeCatalog } from './merge-catalog'
import { useSubscriptions } from './subscriptions'
import type { Source } from '../types'

export const dataUrl = (path: string) => `${import.meta.env.BASE_URL}data/${path}`

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

export function useCatalog() {
  const custom = useLibrary((s) => s.sources)
  const repos = useSubscriptions((s) => s.repos)
  const query = useQuery({ queryKey: ['catalog'], queryFn: () => fetchJson<Source[]>(dataUrl('sources.json')) })
  return { ...query, data: query.data && mergeCatalog(query.data, custom, repos) }
}
