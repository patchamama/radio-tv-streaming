import { ACTIONS, GESTURES, useGestures, type Action } from '../../shared/gestures/store'
import { useT } from '../../shared/i18n/prefs'

export function GestureSection() {
  const t = useT()
  const chosen = useGestures()
  return (
    <>
      <div className="flex flex-col gap-2">
        {GESTURES.map((gesture) => (
          <label key={gesture} className="flex flex-wrap items-center gap-3">
            <span className="min-w-40">{t(`gesture.${gesture}`)}</span>
            <select className="field" value={chosen[gesture]} onChange={(e) => useGestures.setState({ [gesture]: e.target.value as Action })}>
              {ACTIONS.map((a) => <option key={a} value={a}>{t(`action.${a}`)}</option>)}
            </select>
          </label>
        ))}
      </div>
      <p className="mt-1 text-sm opacity-70">{t('gesturesHelp')}</p>
    </>
  )
}
