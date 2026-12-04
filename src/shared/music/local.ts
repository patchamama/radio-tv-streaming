/** Music of the device is copied here under addresses that exist nowhere else. */
export const MUSIC_CACHE = 'rg-music'
export const MUSIC_ADDRESS = 'https://my-music.invalid/'

export const isLocalMusic = (url: string) => url.startsWith(MUSIC_ADDRESS)
