import { LANGS, type Lang } from '../i18n/messages'
import { usePrefs, useT } from '../i18n/prefs'
import { Flag } from './Flag'
import { Menu } from './Menu'

const NAMES: Record<Lang, string> = { es: 'Español', en: 'English', de: 'Deutsch' }

/** Language of the interface. */
export function LanguageMenu() {
  const t = useT()
  const { lang, setLang } = usePrefs()
  return (
    <Menu label={t('language')} value={lang} align="left" buttonClass="btn" onChange={(value) => setLang(value as Lang)}
      options={LANGS.map((l) => ({ value: l, text: NAMES[l], icon: <Flag code={l} />, lang: l }))} />
  )
}
