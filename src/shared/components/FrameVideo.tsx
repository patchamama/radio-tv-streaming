import { Sizeable } from './Sizeable'

/** The player that a media library offers to other pages. */
export function FrameVideo({ src, title, onClose }: { src: string; title: string; onClose: () => void }) {
  return (
    <Sizeable title={title} className="mb-2" onClose={onClose}>
      <iframe className="aspect-video w-full rounded bg-black" src={src} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
    </Sizeable>
  )
}
