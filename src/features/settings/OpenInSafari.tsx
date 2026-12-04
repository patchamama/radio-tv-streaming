import { useState } from 'react'
import { useT } from '../../shared/i18n/prefs'

/** Browsers other than Safari, and web views inside other apps, name themselves or leave "Version/" out. */
export const isOtherIosBrowser = (agent: string) => /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo/.test(agent) || !/Version\/[\d.]+.*Safari/.test(agent)

export function OpenInSafari() {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const address = window.location.href
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {address.startsWith('https://') && (
          // An address scheme Apple does not document: copying the address is the fallback.
          <a className="btn" href={`x-safari-${address}`}>{t('openSafari')}</a>
        )}
        <button type="button" className="btn" onClick={() => void navigator.clipboard.writeText(address).then(() => setCopied(true), () => setCopied(false))}>
          {t('copyAddress')}
        </button>
        <span role="status">{copied && t('copied')}</span>
      </div>
      <p className="opacity-70">{t('safariNote')}</p>
    </div>
  )
}
