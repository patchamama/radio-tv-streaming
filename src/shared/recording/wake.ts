import { useEffect } from 'react'

type Lock = { released?: boolean; release: () => Promise<void> }

let holders = 0
let lock: Lock | null = null

const request = async () => {
  const api = (navigator as { wakeLock?: { request: (kind: 'screen') => Promise<Lock> } }).wakeLock
  if (!api || !holders || document.visibilityState !== 'visible') return
  lock = await api.request('screen').catch(() => null)
}

/** The system may refuse or take the lock back; a touch is a good moment to ask for it again. */
const again = () => {
  if (!lock || lock.released) void request()
}

/**
 * Keeps the screen from turning off by itself while something is being saved: phones stop a web app
 * that is neither seen nor heard. Answers how to let go.
 */
export function keepAwake(): () => void {
  if (!holders++) {
    document.addEventListener('visibilitychange', request)
    document.addEventListener('pointerdown', again)
  }
  void request()
  return () => {
    if (--holders) return
    document.removeEventListener('visibilitychange', request)
    document.removeEventListener('pointerdown', again)
    void lock?.release().catch(() => {})
    lock = null
  }
}

export function useAwake(active: boolean) {
  useEffect(() => (active ? keepAwake() : undefined), [active])
}
