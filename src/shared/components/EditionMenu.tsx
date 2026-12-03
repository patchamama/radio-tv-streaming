import { usePrefs, useT } from '../i18n/prefs'
import { EDITIONS, type Edition } from '../types'
import { Flag } from './Flag'
import { Icon } from './Icon'
import { Menu } from './Menu'

/** Language of the sources being shown. */
export function EditionMenu() {
  const t = useT()
  const edition = usePrefs((s) => s.edition)
  const options = ['', ...EDITIONS].map((value) => ({
    value,
    text: value || t('allLanguages'),
    icon: value ? <Flag code={value as Edition} /> : <Icon name="web" />,
  }))
  return (
    <Menu label={t('sourceLanguage')} value={edition} options={options} compact
      buttonClass="top-button !w-auto gap-1.5 px-3" onChange={(value) => usePrefs.setState({ edition: value as Edition | '' })} />
  )
}
