import { useT } from '../../shared/i18n/prefs'

/** A scholar owl with a graduation cap: it flies in, its eyes look about, its feet shuffle, and it says a word of encouragement. */
export function Owl({ phrase, right }: { phrase: string; right: boolean }) {
  const t = useT()
  return (
    <div className={`owl owl-${right ? 'right' : 'wrong'}`}>
      <svg className="owl-bird" viewBox="0 0 120 130" role="img" aria-label={t('owlAlt')}>
        {/* Wings flap while it flies in. */}
        <g className="owl-wing owl-wing-left"><path d="M22 62 C2 66 0 98 18 104 C24 90 26 76 28 66 Z" fill="#8b5e34" /></g>
        <g className="owl-wing owl-wing-right"><path d="M98 62 C118 66 120 98 102 104 C96 90 94 76 92 66 Z" fill="#8b5e34" /></g>
        <ellipse cx="60" cy="84" rx="36" ry="38" fill="#a9733f" />
        <ellipse cx="60" cy="92" rx="22" ry="26" fill="#f3e2c3" />
        {[84, 94, 104].map((y) => <path key={y} d={`M48 ${y} q6 5 12 0 q6 5 12 0`} fill="none" stroke="#c9a774" strokeWidth="2" />)}
        <circle cx="60" cy="52" r="30" fill="#a9733f" />
        <circle cx="47" cy="52" r="12" fill="#fff" />
        <circle cx="73" cy="52" r="12" fill="#fff" />
        <circle className="owl-pupil" cx="47" cy="52" r="5" fill="#1e1b2e" />
        <circle className="owl-pupil" cx="73" cy="52" r="5" fill="#1e1b2e" />
        <path d="M55 62 L60 72 L65 62 Z" fill="#f2a516" />
        {/* The graduation cap and its tassel. */}
        <path d="M24 30 L60 14 L96 30 L60 44 Z" fill="#23233a" />
        <path d="M42 36 L42 46 Q60 54 78 46 L78 36 L60 44 Z" fill="#2f2f4d" />
        <path className="owl-tassel" d="M94 31 L94 48" stroke="#f2c230" strokeWidth="3" strokeLinecap="round" />
        <circle className="owl-tassel" cx="94" cy="50" r="3.5" fill="#f2c230" />
        <g className="owl-foot owl-foot-left"><path d="M44 120 l-6 8 M44 120 l0 9 M44 120 l6 8" stroke="#f2a516" strokeWidth="3.5" strokeLinecap="round" /></g>
        <g className="owl-foot owl-foot-right"><path d="M76 120 l-6 8 M76 120 l0 9 M76 120 l6 8" stroke="#f2a516" strokeWidth="3.5" strokeLinecap="round" /></g>
      </svg>
      <p className="owl-bubble" role="status">{phrase}</p>
    </div>
  )
}
