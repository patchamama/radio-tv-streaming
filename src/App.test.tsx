import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { usePrefs } from './shared/i18n/prefs'

const catalog = [
  { id: 'dlf', name: 'Deutschlandfunk', kind: 'radio', edition: 'de', category: 'news', url: 'u', homepage: 'h' },
]

beforeEach(() => {
  usePrefs.setState({ lang: 'es' })
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(catalog))))
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
})

it('shows the app version in the banner', () => {
  render(<App />)
  expect(screen.getByRole('banner')).toHaveTextContent(`v${__APP_VERSION__}`)
})

it('switches the interface language', async () => {
  render(<App />)
  await userEvent.selectOptions(screen.getByLabelText('Idioma'), 'de')
  expect(screen.getByLabelText('Sprache')).toBeInTheDocument()
})

it('lists live radio and plays the chosen station', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: /Escuchar Deutschlandfunk/ }))
  expect(screen.getByRole('region', { name: 'Reproductor' })).toHaveTextContent('Deutschlandfunk')
})
