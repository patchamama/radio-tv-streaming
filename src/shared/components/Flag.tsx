import type { ReactNode } from 'react'

const bands = (colors: [string, string, string], weights = [1, 1, 1]) => {
  let y = 0
  const total = weights.reduce((a, b) => a + b, 0)
  return colors.map((fill, i) => {
    const h = (16 * weights[i]) / total
    const band = <rect key={i} y={y} width="24" height={h} fill={fill} />
    y += h
    return band
  })
}

const GB = (
  <>
    <rect width="24" height="16" fill="#012169" />
    <path d="M0 0l24 16M24 0L0 16" stroke="#fff" strokeWidth="3.2" />
    <path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.2" />
    <path d="M12 0v16M0 8h24" stroke="#fff" strokeWidth="5.4" />
    <path d="M12 0v16M0 8h24" stroke="#C8102E" strokeWidth="3.2" />
  </>
)

// Drawn as SVG because Windows does not render flag emoji.
const FLAGS: Record<string, ReactNode> = {
  de: bands(['#000', '#DD0000', '#FFCE00']),
  es: bands(['#AA151B', '#F1BF00', '#AA151B'], [1, 2, 1]),
  en: GB,
  'en-GB': GB,
  'en-US': (
    <>
      <rect width="24" height="16" fill="#fff" />
      {[0, 2, 4, 6].map((i) => <rect key={i} y={i * 2.3} width="24" height="2.1" fill="#B22234" />)}
      <rect width="11" height="9" fill="#3C3B6E" />
    </>
  ),
  'es-MX': (
    <>
      <rect width="8" height="16" fill="#006847" />
      <rect x="8" width="8" height="16" fill="#fff" />
      <rect x="16" width="8" height="16" fill="#CE1126" />
      <circle cx="12" cy="8" r="2.2" fill="#8C6B2F" />
    </>
  ),
  'pt-PT': (
    <>
      <rect width="24" height="16" fill="#DA291C" />
      <rect width="9.6" height="16" fill="#046A38" />
      <circle cx="9.6" cy="8" r="3.2" fill="#FFE900" />
      <circle cx="9.6" cy="8" r="1.6" fill="#DA291C" />
    </>
  ),
  'pt-BR': (
    <>
      <rect width="24" height="16" fill="#009C3B" />
      <path d="M12 1.8 21.8 8 12 14.2 2.2 8z" fill="#FFDF00" />
      <circle cx="12" cy="8" r="3.4" fill="#002776" />
    </>
  ),
  'es-CU': (
    <>
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} y={i * 3.2} width="24" height="3.2" fill={i % 2 ? '#fff' : '#002A8F'} />)}
      <path d="M0 0l12 8-12 8z" fill="#CF142B" />
      <circle cx="4" cy="8" r="1.7" fill="#fff" />
    </>
  ),
}

export function Flag({ code }: { code: string }) {
  return (
    <svg viewBox="0 0 24 16" width="24" height="16" aria-hidden="true" className="shrink-0 rounded-sm ring-1 ring-black/20">
      {FLAGS[code === 'es-ES' ? 'es' : code]}
    </svg>
  )
}
