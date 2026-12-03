export interface Stamped {
  id: string
  updatedAt: number
  deleted?: boolean
}

export type Collection<T extends Stamped> = Record<string, T>

/** Last write wins per record; deletions travel as tombstones. */
export function merge<T extends Stamped>(local: Collection<T>, remote: Collection<T>): Collection<T> {
  const out: Collection<T> = { ...local }
  for (const [id, record] of Object.entries(remote)) {
    if (!out[id] || record.updatedAt > out[id].updatedAt) out[id] = record
  }
  return out
}
