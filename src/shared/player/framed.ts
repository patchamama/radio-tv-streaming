import type { Track } from '../types'

/** What only the player of another publisher can show, in a frame. */
export const isFramed = (track?: Track | null) => !!(track?.videoId || track?.embed)
