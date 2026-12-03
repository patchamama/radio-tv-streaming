/** Tries each way of reading the audio until one works. */
export async function withFallback(attempts: (() => Promise<void>)[], cancelled: () => boolean, onSwitch: () => void) {
  for (let i = 0; ; i++) {
    try {
      return await attempts[i]()
    } catch (error) {
      if (cancelled() || i === attempts.length - 1) throw error
      onSwitch()
    }
  }
}
