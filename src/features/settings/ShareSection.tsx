import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { useT } from '../../shared/i18n/prefs'

const PUBLIC_URL = 'https://patchamama.github.io/radio-tv-streaming/'

/** A phone cannot open a localhost address, so local runs share the published site. */
export const shareUrl = ({ protocol, hostname, origin, pathname }: URL | Location) =>
  protocol !== 'https:' || hostname === 'localhost' || hostname === '127.0.0.1' ? PUBLIC_URL : origin + pathname

export function ShareSection() {
  const t = useT()
  const url = shareUrl(window.location)
  const [image, setImage] = useState('')
  useEffect(() => {
    void QRCode.toString(url, { type: 'svg', margin: 2 }).then((svg) => setImage(`data:image/svg+xml,${encodeURIComponent(svg)}`))
  }, [url])
  return (
    <div className="flex flex-wrap items-center gap-4">
      {image && <img src={image} alt={`${t('qrCode')}: ${url}`} className="h-44 w-44 rounded bg-white" />}
      <div className="space-y-2">
        <p className="text-sm">{t('scanHint')}</p>
        <a className="link" href={url} target="_blank" rel="noreferrer">{url}</a>
        <div>
          <button className="btn" onClick={() => void navigator.clipboard?.writeText(url)}>{t('copy')}</button>
        </div>
      </div>
    </div>
  )
}
