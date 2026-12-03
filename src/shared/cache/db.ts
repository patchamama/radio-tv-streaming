import { normalize } from '../catalog/filter'

export interface Cached {
  id: string
  title: string
  summary?: string
  subtitle?: string
  date?: string
}

const STORE = 'contents'
const LIMIT = 5000

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('radio-tv-streaming', 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  if (typeof indexedDB === 'undefined') return undefined
  const db = await open()
  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = work(tx.objectStore(STORE))
    tx.oncomplete = () => {
      db.close()
      resolve(req ? req.result : undefined)
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error)
    }
  })
}

export async function cachePut(items: Cached[]): Promise<void> {
  if (!items.length) return
  const savedAt = Date.now()
  await run('readwrite', (store) => {
    for (const item of items) store.put({ ...item, savedAt })
    const count = store.count()
    count.onsuccess = () => {
      let extra = count.result - LIMIT
      if (extra <= 0) return
      const cursor = store.openCursor()
      cursor.onsuccess = () => {
        if (cursor.result && extra-- > 0) {
          cursor.result.delete()
          cursor.result.continue()
        }
      }
    }
  })
}

export async function cacheSearch<T extends Cached = Cached>(query: string, limit = 50): Promise<T[]> {
  const all = ((await run('readonly', (s) => s.getAll())) ?? []) as T[]
  const needle = normalize(query)
  return all
    .filter((r) => normalize(`${r.title} ${r.subtitle ?? ''} ${r.summary ?? ''}`).includes(needle))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    .slice(0, limit)
}

export const cacheClear = async () => {
  await run('readwrite', (s) => s.clear())
}
