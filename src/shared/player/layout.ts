/** Where the player sits on tablets and desktops. Phones always keep it at the bottom. */
export const POSITIONS = ['right', 'left', 'top', 'bottom'] as const
export type PlayerPosition = (typeof POSITIONS)[number]

const SIDE = 'md:top-0 md:max-h-none md:w-(--player-w) md:border-t-0'

export const PLAYER_CLASS: Record<PlayerPosition, string> = {
  right: `${SIDE} md:left-auto md:border-l`,
  left: `${SIDE} md:right-auto md:left-0 md:border-r`,
  top: 'md:sticky md:order-first md:max-h-[45vh] md:border-b md:border-t-0',
  bottom: '',
}

/** The player measures itself: the last cards must be able to scroll above it. */
const BELOW = 'pb-(--player-room,16rem)'

/** How much room the page leaves to the player. */
export const PAGE_CLASS: Record<PlayerPosition, string> = {
  right: `${BELOW} md:pb-4 md:pr-(--player-w)`,
  left: `${BELOW} md:pb-4 md:pl-(--player-w)`,
  top: `${BELOW} md:pb-4 flex flex-col`,
  bottom: BELOW,
}

export type PanelState = 'normal' | 'max' | 'min'

/** A minimized player is a thin strip at the bottom, wherever it was; a maximized one covers the window. */
export const pageClass = (position: PlayerPosition, panel: PanelState) =>
  panel === 'min' ? 'pb-(--player-room,7rem)' : PAGE_CLASS[position]
