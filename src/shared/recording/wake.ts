type Lock = { release: () => Promise<void> }

let holders = 0
let lock: Lock | null = null

const request = async () => {
  const api = (navigator as { wakeLock?: { request: (kind: 'screen') => Promise<Lock> } }).wakeLock
  if (!api || !holders || document.visibilityState !== 'visible') return
  lock = await api.request('screen').catch(() => null)
}

/**
 * Keeps the screen from turning off by itself while something is being saved: phones stop a web app
 * that is neither seen nor heard. Answers how to let go.
 */
export function keepAwake(): () => void {
  if (!holders++) document.addEventListener('visibilitychange', request)
  void request()
  return () => {
    if (--holders) return
    document.removeEventListener('visibilitychange', request)
    void lock?.release().catch(() => {})
    lock = null
  }
}
