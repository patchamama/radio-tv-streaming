import { rememberPlaying } from './player/carry-on'

/** Is `candidate` a later version than `current`? Anything that is not x.y.z never is. */
export function isNewer(candidate: string, current: string): boolean {
  if (!/^\d+\.\d+\.\d+$/.test(candidate)) return false
  return candidate.localeCompare(current, undefined, { numeric: true }) > 0
}

/** The version published on the server right now, or null when it cannot be read. */
export async function publishedVersion(): Promise<string | null> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' })
    const body = (await response.json()) as { version?: unknown }
    return response.ok && typeof body.version === 'string' ? body.version : null
  } catch {
    return null
  }
}

/** Installs the new service worker (it replaces the cached app itself) and reloads the page. */
export async function applyUpdate(): Promise<void> {
  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    await registration?.update()
    const worker = registration?.installing ?? registration?.waiting
    if (worker) {
      await new Promise<void>((done) => {
        // A slow or failed installation must not leave the button doing nothing.
        const timer = setTimeout(done, 15000)
        worker.addEventListener('statechange', () => {
          if (worker.state !== 'activated' && worker.state !== 'redundant') return
          clearTimeout(timer)
          done()
        })
      })
    }
  } finally {
    rememberPlaying()
    window.location.reload()
  }
}
