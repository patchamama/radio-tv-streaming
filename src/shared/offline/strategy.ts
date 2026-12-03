export type Strategy = 'cache-first' | 'network-first' | 'bypass'

/** Must stay self-contained: its source is inlined into the generated service worker. */
export function strategy(url: string, scope: string): Strategy {
  if (!url.startsWith(scope)) return 'bypass'
  return url.startsWith(scope + 'assets/') ? 'cache-first' : 'network-first'
}
