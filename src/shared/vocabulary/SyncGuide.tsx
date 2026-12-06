import { useT } from '../i18n/prefs'

export const README_SYNC = 'https://github.com/patchamama/radio-tv-streaming#your-data-and-sync'

/** What to do to keep the data and have it on every device, in three steps, with the way to the full guide. */
export function SyncGuide() {
  const t = useT()
  return (
    <section className="space-y-1 text-sm" aria-labelledby="sync-guide-title">
      <h4 id="sync-guide-title" className="font-medium">{t('syncGuideTitle')}</h4>
      <ol className="list-decimal space-y-0.5 pl-5">
        <li>{t('syncGuideStep1')}</li>
        <li>{t('syncGuideStep2')}</li>
        <li>{t('syncGuideStep3')}</li>
      </ol>
      <p className="opacity-80">{t('syncGuideUser')}</p>
      <a className="link" href={README_SYNC} target="_blank" rel="noopener noreferrer">{t('syncGuideLink')}</a>
    </section>
  )
}
