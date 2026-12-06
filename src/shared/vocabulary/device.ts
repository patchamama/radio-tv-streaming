const KEY = 'rg-device'

/** Names this device among the others that keep their vocabulary in the same repository. Made once, then kept. */
export function deviceId(): string {
  const kept = localStorage.getItem(KEY)
  if (kept && /^[\w-]+$/.test(kept)) return kept
  const id = `d-${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`
  localStorage.setItem(KEY, id)
  return id
}
