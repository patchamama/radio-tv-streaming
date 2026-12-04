import { useT } from '../i18n/prefs'
import { playerToggle } from '../player/element'
import { usePlayer } from '../player/store'

interface Props {
  label: string
  onClick: () => void
  /** Address of what the button plays, and its name: with both, it follows the player. */
  url?: string
  name?: string
}

/** On the card in the player the button plays and pauses it, and rings turn around it while it sounds. */
export function PlayButton({ label, onClick, url, name }: Props) {
  const t = useT()
  const loaded = usePlayer((s) => !!url && s.track?.url === url)
  const sounding = usePlayer((s) => s.sounding) && loaded
  const text = sounding ? `${t('pause')}: ${name}` : label
  return (
    <button type="button" data-play className={`icon-action${sounding ? ' is-sounding' : ''}`} aria-label={text} title={text} onClick={() => (loaded && playerToggle.current ? playerToggle.current() : onClick())}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d="M8 5v14l11-7z" />
      </svg>
    </button>
  )
}
