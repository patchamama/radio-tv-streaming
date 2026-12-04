import { useEffect, useRef, useState } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { readQr } from './qr-decode'

/** Reads a QR code with the camera or from a picture of it. */
export function QrScanner({ onText }: { onText: (text: string) => void }) {
  const t = useT()
  const [camera, setCamera] = useState(false)
  const [error, setError] = useState('')
  const video = useRef<HTMLVideoElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const found = useRef(onText)
  useEffect(() => {
    found.current = onText
  })

  useEffect(() => {
    if (!camera) return
    let stream: MediaStream | undefined
    let timer: ReturnType<typeof setInterval> | undefined
    let stopped = false
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then(async (media) => {
        stream = media
        if (stopped) return media.getTracks().forEach((track) => track.stop())
        const element = video.current!
        element.srcObject = media
        await element.play()
        timer = setInterval(() => {
          const text = readQr(element, element.videoWidth, element.videoHeight)
          if (!text) return
          setCamera(false)
          found.current(text)
        }, 300)
      })
      .catch(() => {
        setError(t('noCamera'))
        setCamera(false)
      })
    return () => {
      stopped = true
      clearInterval(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }
    // The translation function changes on every render; only the camera switch matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera])

  const fromPicture = async (file: File) => {
    try {
      const picture = await createImageBitmap(file)
      const text = readQr(picture, picture.width, picture.height)
      if (text) found.current(text)
      else setError(t('noQr'))
    } catch {
      setError(t('noQr'))
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primary" aria-pressed={camera} onClick={() => { setError(''); setCamera(!camera) }}>{camera ? t('close') : t('scanQr')}</button>
        <button type="button" className="btn" onClick={() => { setError(''); picker.current?.click() }}>{t('qrFromPicture')}</button>
        <input ref={picker} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" aria-label={t('qrFromPicture')} onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void fromPicture(file)
        }} />
      </div>
      {camera && <video ref={video} className="w-full max-w-sm rounded bg-black" muted playsInline aria-label={t('scanQr')} />}
      <p role="status" className="text-sm">{error}</p>
    </div>
  )
}
