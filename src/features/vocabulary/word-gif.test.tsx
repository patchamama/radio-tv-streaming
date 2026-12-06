import { render, screen, waitFor } from '@testing-library/react'
import { usePrefs } from '../../shared/i18n/prefs'
import { useSecrets } from '../../shared/secrets'
import type { Entry } from '../../shared/vocabulary/store'
import { WordGif } from './WordGif'

const entry = { id: 'a', word: 'Katze', lang: 'de', into: 'es', translation: 'gato', english: 'cat', line: 'Die Katze schläft.', at: 1, updatedAt: 1, source: { title: 'x' } } as unknown as Entry

beforeEach(() => {
  usePrefs.setState({ lang: 'en', giphy: true })
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ data: [{ title: 'cat', url: 'https://giphy.com/gifs/c', images: { fixed_height: { url: 'https://media.giphy.com/cat.gif' } } }] }))))
})
afterEach(() => vi.unstubAllGlobals())

it('shows a GIF found for the English word, with the Giphy credit', async () => {
  useSecrets.setState({ accounts: [{ id: 'g', platform: 'giphy', label: 'g', fields: { key: 'K' } }] })
  render(<WordGif entry={entry} />)
  const img = await screen.findByRole('img', { name: 'GIF related to the word' })
  expect(img).toHaveAttribute('src', 'https://media.giphy.com/cat.gif')
  expect(screen.getByRole('link', { name: 'Powered by GIPHY' })).toBeInTheDocument()
  expect(String((vi.mocked(fetch).mock.calls[0] as unknown[])[0])).toContain('q=cat')
})

it('shows nothing and asks nothing when the option is off or the vault has no key', async () => {
  useSecrets.setState({ accounts: [] })
  const { container } = render(<WordGif entry={entry} />)
  await waitFor(() => expect(container).toBeEmptyDOMElement())
  usePrefs.setState({ giphy: false })
  useSecrets.setState({ accounts: [{ id: 'g', platform: 'giphy', label: 'g', fields: { key: 'K' } }] })
  const off = render(<WordGif entry={entry} />)
  expect(off.container).toBeEmptyDOMElement()
  expect(fetch).not.toHaveBeenCalled()
})
