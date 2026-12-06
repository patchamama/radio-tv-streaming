import { useState } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { useVocabulary } from '../../shared/vocabulary/store'

/** What can be done with the words that are selected. */
export function Bulk({ ids, categories, everyone, clear }: { ids: string[]; categories: string[]; everyone: () => void; clear: () => void }) {
  const t = useT()
  const [category, setCategory] = useState('')
  const [fresh, setFresh] = useState('')
  const [sure, setSure] = useState(false)
  const chosen = categories.includes(category) ? category : categories[0] ?? ''
  const { setKnown, assign, addCategory, removeMany } = useVocabulary.getState()
  return (
    <div role="region" aria-label={t('vSelected').replace('{count}', String(ids.length))} className="bulk-bar">
      <strong>{t('vSelected').replace('{count}', String(ids.length))}</strong>
      <button type="button" className="btn" onClick={everyone}>{t('vSelectAll')}</button>
      <button type="button" className="btn" onClick={clear}>{t('vSelectNone')}</button>
      {ids.length > 0 && (
        <>
          <button type="button" className="btn" onClick={() => setKnown(ids, true)}>{t('vMarkKnown')}</button>
          <button type="button" className="btn" onClick={() => setKnown(ids, false)}>{t('vMarkUnknown')}</button>
          <button type="button" className="btn" onClick={() => useVocabulary.getState().setFavorite(ids, true)}>{t('vMarkFavourite')}</button>
          <button type="button" className="btn" onClick={() => useVocabulary.getState().setFavorite(ids, false)}>{t('vMarkNotFavourite')}</button>
          {categories.length > 0 && (
            <span className="flex flex-wrap items-center gap-1">
              <select className="field" aria-label={t('vCategory')} value={chosen} onChange={(e) => setCategory(e.target.value)}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <button type="button" className="btn" onClick={() => assign(ids, chosen, true)}>{t('vAddToCategory')}</button>
              <button type="button" className="btn" onClick={() => assign(ids, chosen, false)}>{t('vRemoveFromCategory')}</button>
            </span>
          )}
        </>
      )}
      <form className="flex items-center gap-1" onSubmit={(e) => {
        e.preventDefault()
        const name = fresh.trim()
        if (!name) return
        addCategory(name)
        // A new category takes the selected words at once: that is why it is made.
        const made = useVocabulary.getState().categories.find((c) => c.toLowerCase() === name.toLowerCase())
        if (made && ids.length) assign(ids, made, true)
        setCategory(made ?? '')
        setFresh('')
      }}>
        <input className="field" aria-label={t('vNewCategory')} placeholder={t('vNewCategory')} value={fresh} maxLength={40} onChange={(e) => setFresh(e.target.value)} />
        <button className="btn">{t('vCreateCategory')}</button>
      </form>
      {ids.length > 0 && (
        sure ? (
          <button type="button" className="btn stop-button" onClick={() => {
            removeMany(ids)
            clear()
            setSure(false)
          }}>{t('vConfirmDelete').replace('{count}', String(ids.length))}</button>
        ) : (
          <button type="button" className="btn" onClick={() => setSure(true)}>{t('vDeleteSelected')}</button>
        )
      )}
    </div>
  )
}
