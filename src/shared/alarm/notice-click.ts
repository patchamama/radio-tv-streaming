interface Window {
  url: string
  focus: () => unknown
}

interface Windows {
  matchAll: (options: { type: 'window'; includeUncontrolled: boolean }) => Promise<readonly Window[]>
  openWindow: (url: string) => unknown
}

/**
 * What a tap on the warning does: back to the app, or opening it where night mode is started.
 * Copied into the service worker as text, so it must stay self-contained.
 */
export async function openFromNotice(clients: Windows, scope: string) {
  const open = await clients.matchAll({ type: 'window', includeUncontrolled: true })
  const own = open.find((w) => w.url.startsWith(scope))
  await (own ? own.focus() : clients.openWindow(scope + '#settings'))
}
