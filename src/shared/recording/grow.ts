import { offlineUrl } from '../offline/downloads'
import { recordingId } from './files'
import { useRecordings } from './store'

/**
 * A recording being saved is heard as it was when its playback started. This waits until there is
 * more after `at` and loads it again there. Answers false once the recording holds nothing more.
 */
export async function playOn(el: HTMLMediaElement, url: string, at: number, still: () => boolean): Promise<boolean> {
  const id = recordingId(url)
  for (;;) {
    const r = useRecordings.getState().items[id]
    if (!r || !still()) return false
    if (r.seconds > at + 2) break
    if (r.capture !== 'on') return false
    await new Promise((done) => setTimeout(done, 3000))
  }
  const fresh = await offlineUrl(url)
  if (!fresh || !still()) return false
  const former = el.src
  el.addEventListener(
    'loadedmetadata',
    () => {
      el.currentTime = at
      void el.play()?.catch(() => {})
    },
    { once: true },
  )
  el.src = fresh
  URL.revokeObjectURL(former)
  return true
}
