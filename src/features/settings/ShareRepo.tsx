import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { useT } from '../../shared/i18n/prefs'
import type { Account } from '../../shared/secrets'
import { sourceLink } from './source-link'

/** A QR code to add this repository on another device. It is drawn here and sent nowhere. */
export function ShareRepo({ account }: { account: Account }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [withToken, setWithToken] = useState(false)
  const [drawn, setDrawn] = useState({ link: '', image: '' })
  const link = sourceLink({ repo: account.fields.repo, name: account.label, token: withToken ? account.fields.token : undefined })
  useEffect(() => {
    if (open) void QRCode.toString(link, { type: 'svg', margin: 2 }).then((svg) => setDrawn({ link, image: `data:image/svg+xml,${encodeURIComponent(svg)}` }))
  }, [open, link])
  return (
    <>
      <button type="button" className="btn" aria-expanded={open} onClick={() => { setOpen(!open); setWithToken(false) }}>{t('qrCode')}</button>
      {open && (
        <div className="w-full space-y-2 text-sm">
          {drawn.link === link && <img src={drawn.image} data-link={link} alt={`${t('qrCode')}: ${account.fields.repo}`} className="h-56 w-56 rounded bg-white" />}
          {account.fields.token && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={withToken} onChange={(e) => setWithToken(e.target.checked)} />
              {t('includeToken')}
            </label>
          )}
          {withToken && <p role="alert" className="font-semibold text-red-700 dark:text-red-300">{t('tokenWarning')}</p>}
        </div>
      )}
    </>
  )
}
