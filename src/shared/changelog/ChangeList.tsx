import { usePrefs } from '../i18n/prefs'
import type { Change } from './changes'

export function ChangeList({ changes }: { changes: Change[] }) {
  const lang = usePrefs((s) => s.lang)
  return (
    <ul className="change-list">
      {changes.map((c) => (
        <li key={c.version}>
          <strong>v{c.version}</strong> <span>{c[lang]}</span>
        </li>
      ))}
    </ul>
  )
}
