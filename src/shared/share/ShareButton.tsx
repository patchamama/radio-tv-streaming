import { useState } from 'react'
import { Icon } from '../components/Icon'
import { useT } from '../i18n/prefs'
import { isLocalMusic } from '../music/local'
import { shareUrl, type Shared } from './link'
import { knownSources, withSource } from './origin'

/** Sends the link through the share sheet of the device; without one, copies it. */
export function ShareButton({ item }: { item: Shared }) {
  const t = useT()
  const [done, setDone] = useState<'' | 'copied' | 'failed'>('')
  const [url, setUrl] = useState('')
  const send = async () => {
    const url = shareUrl(withSource(item, knownSources.current))
    setUrl(url)
    try {
      if (navigator.share) return await navigator.share({ title: item.title, text: item.title, url })
      await navigator.clipboard.writeText(url)
      setDone('copied')
    } catch (error) {
      // Closing the share sheet is not a failure.
      if ((error as Error).name !== 'AbortError') setDone('failed')
    }
  }
  // Music of this device exists nowhere else.
  if (item.url && isLocalMusic(item.url)) return null
  const text = t(done === 'copied' ? 'linkCopied' : 'share')
  return (
    <>
      <button type="button" className={`icon-action${done === 'copied' ? ' is-saved' : ''}`} aria-label={`${text}: ${item.title}`} title={text} onClick={() => void send()}>
        <Icon name={done === 'copied' ? 'saved' : 'share'} />
      </button>
      {done === 'failed' && <input className="field w-full" readOnly aria-label={t('share')} value={url} onFocus={(e) => e.target.select()} />}
    </>
  )
}
