import { TICKER_SPEEDS, usePrefs, useT, type TickerSpeed } from '../../shared/i18n/prefs'

export function TickerSection() {
  const t = useT()
  const { ticker, tickerSpeed } = usePrefs()
  return (
    <div className="flex flex-wrap items-center gap-4 text-sm">
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={ticker} onChange={(e) => usePrefs.setState({ ticker: e.target.checked })} />
        {t('showHeadlines')}
      </label>
      <label>
        {t('headlinesSpeed')}{' '}
        <select className="field" value={tickerSpeed} disabled={!ticker} onChange={(e) => usePrefs.setState({ tickerSpeed: e.target.value as TickerSpeed })}>
          {TICKER_SPEEDS.map((s) => <option key={s} value={s}>{t(`speed.${s}`)}</option>)}
        </select>
      </label>
    </div>
  )
}
