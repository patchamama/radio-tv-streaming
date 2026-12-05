/** Seconds of text ready ahead of the sound that leave room to spare, or at least some. */
const GOOD = 5
const SOME = 2
/** Running out this often within this time is no chance. */
const TIMES = 3
const WITHIN = 120_000
/** Writing that takes this share of the sound's length leaves too little to make up for anything. */
const SLOW = 0.5
const LAST = 6

export type ReserveLevel = 'good' | 'low' | 'out'

export const reserveLevel = (seconds: number): ReserveLevel => (seconds >= GOOD ? 'good' : seconds >= SOME ? 'low' : 'out')

/** Tells why the reserve keeps running out: a slow model can be changed, a slow broadcast cannot. */
export function createHealth() {
  let warm = false
  let shares: number[] = []
  let scares: number[] = []
  return {
    wrote(took: number, seconds: number) {
      // The first piece also pays for getting the model going.
      if (!warm) return void (warm = true)
      shares = [...shares, took / seconds].slice(-LAST)
    },
    /** True when a quicker model is called for. */
    ranOut(now: number): boolean {
      scares = [...scares.filter((at) => now - at < WITHIN), now]
      if (scares.length < TIMES || !shares.length) return false
      if (shares.reduce((a, b) => a + b, 0) / shares.length <= SLOW) return false
      scares = []
      shares = []
      warm = false
      return true
    },
  }
}
