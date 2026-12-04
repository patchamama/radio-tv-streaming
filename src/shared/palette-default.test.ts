import { usePrefs } from './i18n/prefs'

it('starts with the grape (Traube) colors', () => {
  expect(usePrefs.getInitialState().palette).toBe('grape')
})

it('moves the former default to grape and keeps a chosen color', async () => {
  for (const [stored, expected] of [['ocean', 'grape'], ['forest', 'forest']]) {
    localStorage.setItem('rg-prefs', JSON.stringify({ state: { palette: stored }, version: 1 }))
    await usePrefs.persist.rehydrate()
    expect(usePrefs.getState().palette).toBe(expected)
  }
})
