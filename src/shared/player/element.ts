/** The element currently producing sound, for features that need to listen to it. */
export const playerElement: { current: HTMLMediaElement | null } = { current: null }

/** Plays or pauses whatever player is mounted, for buttons outside of it. */
export const playerToggle: { current: (() => void) | null } = { current: null }
