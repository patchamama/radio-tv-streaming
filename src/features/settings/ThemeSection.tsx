import { DISPLAYS, usePrefs, useT, type Display } from '../../shared/i18n/prefs'
import { MODES, PALETTES } from '../../shared/theme'

export function ThemeSection() {
  const t = useT()
  const { palette, mode, setTheme, display, setDisplay } = usePrefs()
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div role="radiogroup" aria-label={t('palette')} className="flex flex-wrap gap-2">
        {PALETTES.map((p) => (
          <button key={p} type="button" role="radio" aria-checked={p === palette} className="btn flex items-center gap-2 aria-checked:ring-2 aria-checked:ring-accent" onClick={() => setTheme({ palette: p })}>
            <span aria-hidden="true" className={`swatch swatch-${p}`} />
            {t(`palette.${p}`)}
          </button>
        ))}
      </div>
      <label className="text-sm">
        {t('display')}{' '}
        <select className="field" value={display} onChange={(e) => setDisplay(e.target.value as Display)}>
          {DISPLAYS.map((d) => <option key={d} value={d}>{t(`display.${d}`)}</option>)}
        </select>
      </label>
      <label className="text-sm">
        {t('mode')}{' '}
        <select className="field" value={mode} onChange={(e) => setTheme({ mode: e.target.value as (typeof MODES)[number] })}>
          {MODES.map((m) => <option key={m} value={m}>{t(`mode.${m}`)}</option>)}
        </select>
      </label>
    </div>
  )
}
