const TAG = 'rg-night'

/** Asked for while the touch that starts night mode still counts. */
export function askNotices() {
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission()
}

const worker = () => (typeof Notification !== 'undefined' && Notification.permission === 'granted' ? navigator.serviceWorker?.ready : undefined)

/** Shown by the service worker, so it is there even with the screen locked. */
export async function notify(title: string, body: string) {
  const registration = await worker()
  await registration?.showNotification(title, { body, tag: TAG, requireInteraction: true, icon: `${import.meta.env.BASE_URL}icon-192.png` })
}

export async function clearNotice() {
  const registration = await worker()
  for (const shown of (await registration?.getNotifications({ tag: TAG })) ?? []) shown.close()
}
