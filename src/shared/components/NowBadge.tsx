import { useT } from '../i18n/prefs'
import { PlayerSlot } from '../player/PlayerSlot'
import { usePlayer } from '../player/store'

/** Class and attribute of the card whose audio or video is loaded in the player. */
export function usePlayingCard(url: string | undefined) {
  const on = usePlayer((s) => !!url && s.track?.url === url)
  return { on, className: on ? ' playing' : '', current: on || undefined }
}

/** Says it in words too, so it does not depend on color alone. */
export function NowBadge() {
  const t = useT()
  return (
    <>
      <p className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-2 py-0.5 text-xs font-bold uppercase text-white">
        <span aria-hidden="true">▶</span> {t('playing')}
      </p>
      <PlayerSlot />
    </>
  )
}
