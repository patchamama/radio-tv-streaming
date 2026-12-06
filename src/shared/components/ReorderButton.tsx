import { useT } from '../i18n/prefs'
import { useOrder } from '../catalog/order'

/** Turns on the buttons that move the cards of a list, and off again. */
export function ReorderButton() {
  const t = useT()
  const moving = useOrder((s) => s.moving)
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3">
      <button type="button" className={moving ? 'btn-primary' : 'btn'} aria-pressed={moving} onClick={() => useOrder.getState().setMoving(!moving)}>{t(moving ? 'reorderDone' : 'reorder')}</button>
      {moving && <span className="text-sm opacity-70">{t('reorderNote')}</span>}
    </div>
  )
}
