import { useState } from 'react'
import { Icon } from './Icon'

const SHAPE = 'card-image mb-2 aspect-video w-full rounded'

/**
 * The picture of a card. Without one, or when it cannot be loaded, an empty one takes its place;
 * styles show it only in lists where other cards do have pictures, so that all stand evenly.
 */
export function CardImage({ src }: { src?: string }) {
  const [failed, setFailed] = useState<string>()
  if (!src || failed === src) {
    return (
      <div aria-hidden="true" className={`${SHAPE} card-blank items-center justify-center bg-slate-200/70 text-slate-400 dark:bg-slate-800 dark:text-slate-600`}>
        <Icon name="image" size={40} />
      </div>
    )
  }
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className={`${SHAPE} has-picture object-cover`} onError={() => setFailed(src)} />
}
