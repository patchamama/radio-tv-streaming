import { useEffect, useState } from 'react'
import { Sizeable } from '../components/Sizeable'
import type { Track } from '../types'
import { YouTubeVideo } from '../youtube/YouTubeVideo'
import { playerElement } from './element'
import { usePlayer } from './store'

/** A YouTube video or the player of a media library, shown in the player panel. */
export function FramedPlayer({ track }: { track: Track }) {
  const stop = usePlayer((s) => s.stop)
  const setTime = usePlayer((s) => s.setTime)
  // The player asks for a time once; what was asked is kept here and handed to the video.
  const asked = usePlayer((s) => s.seekTo)
  const [seen, setSeen] = useState<number | null>(null)
  const [seek, setSeek] = useState<{ time: number } | null>(null)
  if (asked !== seen) {
    setSeen(asked)
    if (asked !== null) setSeek({ time: asked })
  }
  useEffect(() => {
    if (asked !== null) usePlayer.setState({ seekTo: null })
  }, [asked])
  // Nothing here is an element of ours: what was left from before must not answer for it.
  useEffect(() => {
    playerElement.current = null
    usePlayer.setState({ sounding: false })
  }, [track.url])
  return (
    <div className="mx-auto w-full max-w-xl">
      {track.videoId ? (
        <YouTubeVideo key={track.videoId} videoId={track.videoId} title={track.title} seek={seek} onTime={setTime} onClose={stop} />
      ) : (
        <Sizeable title={track.title} className="mb-2" onClose={stop}>
          <iframe className="aspect-video w-full rounded bg-black" src={track.embed} title={track.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
        </Sizeable>
      )}
    </div>
  )
}
