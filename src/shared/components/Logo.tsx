import { useState } from 'react'

/** Channel logo, or its initial when there is none or it cannot be loaded. */
export function Logo({ src, name, size = 40 }: { src?: string; name: string; size?: number }) {
  const [failed, setFailed] = useState<string>()
  const box = { width: size, height: size }
  if (!src || failed === src) {
    return (
      <span aria-hidden="true" style={box} className="flex shrink-0 items-center justify-center rounded-lg bg-slate-200 text-sm font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-100">
        {name.trim().charAt(0).toUpperCase()}
      </span>
    )
  }
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" style={box} className="shrink-0 rounded-lg bg-white object-contain" onError={() => setFailed(src)} />
}
