import { systemLanguage, usePrefs } from './prefs'

const system = (...languages: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
const stored = async (state: object, version = 3) => {
  localStorage.setItem('rg-prefs', JSON.stringify({ state, version }))
  await usePrefs.persist.rehydrate()
  return usePrefs.getState()
}

it.each([
  [['de-AT', 'en'], 'de'],
  [['es-CU'], 'es'],
  [['fr-FR', 'de-DE'], 'de'],
  [['fr-FR'], 'en'],
])('takes the first known language of the system %j', (languages, expected) => {
  system(...(languages as string[]))
  expect(systemLanguage()).toBe(expected)
})

it('follows the system language until one is chosen', async () => {
  system('de-DE')
  expect((await stored({ lang: 'es', langChosen: false })).lang).toBe('de')
  expect((await stored({ lang: 'es', langChosen: true })).lang).toBe('es')
})

it('remembers that a language was chosen', () => {
  usePrefs.setState({ langChosen: false })
  usePrefs.getState().setLang('en')
  expect(usePrefs.getState()).toMatchObject({ lang: 'en', langChosen: true })
})

it('keeps a language that earlier versions stored unlike the system one', async () => {
  system('de-DE')
  expect((await stored({ lang: 'es' }, 2)).lang).toBe('es')
  expect(await stored({ lang: 'de' }, 2)).toMatchObject({ lang: 'de', langChosen: false })
})
