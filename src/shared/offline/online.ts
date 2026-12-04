import { create } from 'zustand'

const EVERY = 20_000

export const useOnline = create<{ online: boolean }>()(() => ({ online: typeof navigator === 'undefined' || navigator.onLine }))

const set = (online: boolean) => useOnline.setState({ online })

/** A network can be up without reaching anything, so the server is asked from time to time. */
async function probe() {
  if (!navigator.onLine) return set(false)
  if (document.visibilityState === 'hidden') return
  try {
    // Never answered from a copy: the offline worker leaves this file alone.
    await fetch(`${import.meta.env.BASE_URL}version.json?alive=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) })
    set(true)
  } catch {
    set(false)
  }
}

export function watchConnection(): () => void {
  const lost = () => set(false)
  const back = () => set(true)
  window.addEventListener('offline', lost)
  window.addEventListener('online', back)
  set(navigator.onLine)
  const timer = setInterval(() => void probe(), EVERY)
  return () => {
    clearInterval(timer)
    window.removeEventListener('offline', lost)
    window.removeEventListener('online', back)
  }
}
