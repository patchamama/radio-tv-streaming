import { useCatalog } from '../catalog/useCatalog'
import { useT } from '../i18n/prefs'

/** Where to go when a channel of the catalog cannot be played here. */
export function OfficialPage({ url }: { url: string }) {
  const t = useT()
  const source = useCatalog().data?.find((s) => s.url === url)
  if (!source) return null
  return <a className="btn ml-2 inline-block text-slate-900 dark:text-slate-100" href={source.homepage} target="_blank" rel="noreferrer">{t('officialPage')}</a>
}
