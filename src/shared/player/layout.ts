/** Where the player sits on tablets and desktops. Phones always keep it at the bottom. */
export const POSITIONS = ['right', 'left', 'top', 'bottom'] as const
export type PlayerPosition = (typeof POSITIONS)[number]

const SIDE = 'md:top-0 md:max-h-none md:w-80 md:border-t-0 xl:w-[26rem]'

export const PLAYER_CLASS: Record<PlayerPosition, string> = {
  right: `${SIDE} md:left-auto md:border-l`,
  left: `${SIDE} md:right-auto md:left-0 md:border-r`,
  top: 'md:sticky md:order-first md:max-h-[45vh] md:border-b md:border-t-0',
  bottom: '',
}

const BELOW = 'pb-64'

export const PAGE_CLASS: Record<PlayerPosition, string> = {
  right: `${BELOW} md:pb-4 md:pr-80 xl:pr-[26rem]`,
  left: `${BELOW} md:pb-4 md:pl-80 xl:pl-[26rem]`,
  top: `${BELOW} md:pb-4 flex flex-col`,
  bottom: BELOW,
}
