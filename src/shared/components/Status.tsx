import { useT } from '../i18n/prefs'

export function Status({ loading, error, empty }: { loading?: boolean; error?: boolean; empty?: boolean }) {
  const t = useT()
  const key = loading ? 'loading' : error ? 'loadError' : empty ? 'empty' : null
  return key ? <p role="status" className="py-4 opacity-70">{t(key)}</p> : null
}
