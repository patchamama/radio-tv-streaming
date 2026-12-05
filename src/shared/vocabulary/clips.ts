import { isRecording, recordedSound, recordingId } from '../recording/files'
import { useRecordings, type Recording } from '../recording/store'
import { soundOf } from '../speech/heard-sound'
import type { Line } from '../speech/session'
import { useVocabulary } from './store'
import { toWav } from './wav'

const CACHE = 'rg-vocabulary-sound'
const address = (id: string) => `https://vocabulary.invalid/${encodeURIComponent(id)}`
/** Sound taken before and after a line, so that no word is clipped. */
const AROUND = 0.2

export interface Piece {
  blob: Blob
  /** The second of the transcript the piece begins at. */
  from: number
}

/** The piece of a saved recording a line was said in. The tools that cut it are loaded when needed. */
export const pieceOfRecording = (r: Pick<Recording, 'id' | 'type' | 'starts'>) => async (line: Line): Promise<Piece | null> => {
  const sound = await recordedSound(r.id, r.type, r.starts.length)
  if (!sound) return null
  const { cutSound } = await import('./cut')
  return cutSound(sound, line.start - AROUND, line.end + AROUND)
}

/** The piece a line just transcribed was written from, if it is still at hand. */
export async function pieceHeard(line: Line): Promise<Piece | null> {
  const audio = soundOf(line)
  if (!audio) return null
  try {
    const { encodeMp3 } = await import('./encode')
    return { blob: await encodeMp3(audio), from: line.start }
  } catch (error) {
    console.warn('No MP3 can be written here; the sound is kept as WAV:', error)
    return { blob: toWav(audio), from: line.start }
  }
}

/** Where the sound of a line shown for a track is: in its recording when it is one, else in what was just heard. */
export function pieceFor(track: { url: string }) {
  const recording = isRecording(track.url) ? useRecordings.getState().items[recordingId(track.url)] : undefined
  return recording ? pieceOfRecording(recording) : pieceHeard
}

/** Keeps with a word the sound of its sentence. A word is worth keeping without it. */
export async function keepClip(id: string, line: Line, take: (line: Line) => Promise<Piece | null>) {
  try {
    const piece = await take(line)
    if (!piece) return
    await writeClip(id, piece.blob)
    const words = line.words?.map((w) => ({ text: w.text, start: Math.max(0, w.start - piece.from), end: Math.max(0, w.end - piece.from) }))
    useVocabulary.getState().change(id, { clip: { type: piece.blob.type, text: line.text, words } })
  } catch (error) {
    console.warn('The sound of the word could not be kept:', error)
  }
}

export const writeClip = async (id: string, sound: Blob | ArrayBuffer) =>
  (await caches.open(CACHE)).put(address(id), new Response(sound instanceof ArrayBuffer || !('arrayBuffer' in sound) ? sound : await sound.arrayBuffer()))

export async function readClip(id: string, type: string): Promise<Blob | null> {
  const found = await (await caches.open(CACHE)).match(address(id))
  return found ? new Blob([await found.arrayBuffer()], { type }) : null
}

export const removeClip = async (id: string) => void (await (await caches.open(CACHE)).delete(address(id)))

export const extensionOf = (type: string) => ({ 'audio/mpeg': 'mp3', 'audio/aac': 'aac', 'audio/wav': 'wav' })[type] ?? 'm4a'
