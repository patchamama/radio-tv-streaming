export type Strategy = 'cache-first' | 'network-first' | 'bypass'

/** Must stay self-contained: its source is inlined into the generated service worker. */
export function strategy(url: string, scope: string): Strategy {
  // The published version must come from the server, never from this worker's cache.
  if (!url.startsWith(scope) || url.startsWith(scope + 'version.json')) return 'bypass'
  return url.startsWith(scope + 'assets/') ? 'cache-first' : 'network-first'
}
