import type { Line } from '../speech/session'

const CACHE = 'rg-recordings'
/** Kept recordings are played through addresses that only exist in this browser. */
export const RECORDING_ADDRESS = 'https://recordings.invalid/'

export const isRecording = (url = '') => url.startsWith(RECORDING_ADDRESS)
export const recordingId = (url: string) => url.slice(RECORDING_ADDRESS.length)

const store = () => {
  if (typeof caches === 'undefined') throw new Error('Offline storage is not available')
  return caches.open(CACHE)
}
const pieceUrl = (id: string, n: number) => `${RECORDING_ADDRESS}${id}/${n}`
const linesUrl = (id: string) => `${RECORDING_ADDRESS}${id}/lines`

export async function putPiece(id: string, n: number, bytes: Uint8Array<ArrayBuffer>) {
  await (await store()).put(pieceUrl(id, n), new Response(bytes))
}

export async function getPiece(id: string, n: number): Promise<Uint8Array<ArrayBuffer>> {
  const res = await (await store()).match(pieceUrl(id, n))
  if (!res) throw new Error('A part of the recording is missing')
  return new Uint8Array(await res.arrayBuffer())
}

export async function putLines(id: string, lines: Line[]) {
  await (await store()).put(linesUrl(id), new Response(JSON.stringify(lines)))
}

export async function getLines(id: string): Promise<Line[]> {
  const res = await (await store()).match(linesUrl(id))
  return res ? ((await res.json()) as Line[]) : []
}

/** Everything recorded so far as one sound; null when nothing is kept. */
export async function recordedSound(id: string, type: string, pieces: number): Promise<Blob | null> {
  if (!pieces) return null
  const parts: BlobPart[] = []
  for (let n = 0; n < pieces; n++) parts.push(await getPiece(id, n))
  return new Blob(parts, { type })
}

export async function removeFiles(id: string) {
  const cache = await store()
  for (const request of await cache.keys()) if (request.url.startsWith(`${RECORDING_ADDRESS}${id}/`)) await cache.delete(request.url)
}
