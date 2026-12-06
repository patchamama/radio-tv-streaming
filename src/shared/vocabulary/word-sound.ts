import { useCallback, useEffect, useRef, useState } from 'react'
import { readClip } from './clips'
import { takeFloor } from './floor'
import { indexOfWord } from './study'
import type { Entry } from './store'

/** A little before and after the word, so that its first and last sounds are not cut. */
const BEFORE = 0.08
const AFTER = 0.12

export interface Range { start: number; end: number }

/** Where the word is in its sound: the seconds of its beginning and its end, with a margin; null when the sound has no times. */
export function wordRange(entry: Pick<Entry, 'word' | 'clip'>): Range | null {
  const words = entry.clip?.words
  const at = indexOfWord(words, entry.word)
  if (!words || at < 0) return null
  return { start: Math.max(0, words[at].start - BEFORE), end: words[at].end + AFTER }
}

/** Plays the sound of a card, all of it or a range of it, one at a time. */
export function useRangePlayer(entry: Entry) {
  const [playing, setPlaying] = useState(false)
  const [missing, setMissing] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  const watch = useRef(0)
  const giveBack = useRef(() => {})
  const stop = useCallback(() => {
    cancelAnimationFrame(watch.current)
    audio.current?.pause()
    setPlaying(false)
  }, [])
  const play = useCallback(async (range?: Range | null) => {
    stop()
    giveBack.current()
    giveBack.current = takeFloor(stop)
    const found = await readClip(entry.id, entry.clip?.type ?? '').catch(() => null)
    setMissing(!found)
    if (!found) return giveBack.current()
    if (audio.current) URL.revokeObjectURL(audio.current.src)
    const el = new Audio(URL.createObjectURL(found))
    audio.current = el
    const over = () => {
      if (audio.current !== el || (!el.paused && !el.ended)) return
      setPlaying(false)
      giveBack.current()
    }
    el.onended = over
    el.onpause = over
    if (range) el.currentTime = range.start
    setPlaying(true)
    await el.play().catch(() => {
      setPlaying(false)
      giveBack.current()
    })
    if (range) {
      const look = () => {
        if (audio.current !== el || el.paused) return
        if (el.currentTime >= range.end) return void el.pause()
        watch.current = requestAnimationFrame(look)
      }
      watch.current = requestAnimationFrame(look)
    }
  }, [entry, stop])
  useEffect(() => () => {
    stop()
    giveBack.current()
    if (audio.current) URL.revokeObjectURL(audio.current.src)
    audio.current = null
  }, [stop])
  return { play, stop, playing, missing }
}

/** Plays a range of the sound of a card once and answers when it is over; nothing happens if its sound is not kept. */
export async function playOnce(entry: Entry, range: Range | null, signal?: AbortSignal): Promise<void> {
  const found = await readClip(entry.id, entry.clip?.type ?? '').catch(() => null)
  if (!found || signal?.aborted) return
  const el = new Audio(URL.createObjectURL(found))
  if (range) el.currentTime = range.start
  await new Promise<void>((resolve) => {
    let frame = 0
    const done = () => {
      cancelAnimationFrame(frame)
      el.pause()
      URL.revokeObjectURL(el.src)
      resolve()
    }
    signal?.addEventListener('abort', done, { once: true })
    el.onended = done
    el.onerror = done
    el.play().then(() => {
      const look = () => (range && el.currentTime >= range.end ? done() : void (frame = requestAnimationFrame(look)))
      if (range) look()
    }, done)
  })
}
