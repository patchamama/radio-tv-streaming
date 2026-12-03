import { useQuery } from '@tanstack/react-query'
import type { Source } from '../types'

export const dataUrl = (path: string) => `${import.meta.env.BASE_URL}data/${path}`

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

export const useCatalog = () =>
  useQuery({ queryKey: ['catalog'], queryFn: () => fetchJson<Source[]>(dataUrl('sources.json')) })
