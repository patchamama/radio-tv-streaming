import { useEffect, useRef, useState } from 'react'
import { playerElement } from '../../shared/player/element'
import type { Track } from '../../shared/types'
import { canSeek, createRecorder, fresh, liveEdge, toWav } from './rewind'
import type { Chunk } from '../../shared/speech/session'

/** Silences the live player while something earlier sounds; answers how to give the sound back. */
function hush() {
  const el = playerElement.current
  if (!el) return () => {}
  const was = el.muted
  el.muted = true
  return () => {
    el.muted = was
  }
}

function jump(el: HTMLMediaElement, time: number) {
  el.currentTime = time
  void el.play()?.catch(() => {})
}

/**
 * Going back in a live broadcast. Television moves inside the window its channel offers; radio offers
 * none, so what was transcribed is kept and replayed while the live sound waits in silence.
 */
export function useRewind(track: Track) {
  const [where, setWhere] = useState<'video' | 'replay' | null>(null)
  const [at, setAt] = useState(0)
  const [lost, setLost] = useState(false)
  const recorder = useRef(createRecorder())
  /** Whether the times of the lines are those of the player. */
  const byPlayer = useRef(false)
  const replay = useRef<() => void>(null)

  const endReplay = () => {
    replay.current?.()
    replay.current = null
  }
  useEffect(() => () => replay.current?.(), [])

  const live = () => {
    const el = playerElement.current
    const edge = where === 'video' && el ? liveEdge(el) : null
    if (el && edge !== null) jump(el, edge)
    endReplay()
    setWhere(null)
  }

  return {
    where,
    /** The moment sounding in a replay. */
    at,
    /** Whether the moment asked for is no longer available. */
    lost,
    live,
    forget() {
      endReplay()
      recorder.current = createRecorder()
      byPlayer.current = false
      setWhere(null)
      setLost(false)
    },
    /** Says whose clock the coming lines use; sound kept with another clock is of no use. */
    timedBy(player: boolean) {
      if (byPlayer.current !== player) recorder.current = createRecorder()
      byPlayer.current = player
    },
    to(time: number) {
      const el = playerElement.current
      setLost(false)
      if (track.video && byPlayer.current && el && canSeek(el, time)) {
        endReplay()
        jump(el, time)
        setWhere('video')
        return
      }
      const part = recorder.current.from(time)
      if (!part) return setLost(true)
      endReplay()
      const url = URL.createObjectURL(toWav(part.samples))
      const sound = new Audio(url)
      const restore = hush()
      replay.current = () => {
        sound.onended = sound.ontimeupdate = null
        sound.pause()
        URL.revokeObjectURL(url)
        restore()
      }
      sound.ontimeupdate = () => setAt(part.timeAt(sound.currentTime))
      sound.onended = () => {
        endReplay()
        setWhere(null)
      }
      setAt(time)
      setWhere('replay')
      void sound.play()?.catch(() => {})
    },
    /** Passes the sound of a live broadcast on, keeping it to go back to. */
    async *keep(chunks: AsyncIterable<Chunk>, microphone: boolean) {
      for await (const chunk of fresh(chunks)) {
        // The microphone would hear the replay and write it down again.
        if (microphone && replay.current) continue
        recorder.current.add(chunk)
        yield chunk
      }
    },
  }
}
