import { findGif, gifQuery, giphyKey } from './giphy'
import { useSecrets } from './secrets'

afterEach(() => vi.unstubAllGlobals())

it('looks for the English word, and for the word itself when there is none', () => {
  expect(gifQuery({ word: 'Haus', lang: 'de', into: 'es', translation: 'casa', english: 'house' })).toBe('house')
  expect(gifQuery({ word: 'Haus', lang: 'de', into: 'en', translation: 'house' })).toBe('house')
  expect(gifQuery({ word: 'house', lang: 'en', into: 'es', translation: 'casa' })).toBe('house')
  expect(gifQuery({ word: 'Haus', lang: 'de', into: 'es', translation: 'casa' })).toBe('casa')
})

it('asks Giphy once per word, safe for all ages, and keeps what it found', async () => {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ data: [{ title: 'a house', url: 'https://giphy.com/gifs/x', images: { fixed_height: { url: 'https://media.giphy.com/x.gif' } } }] })))
  vi.stubGlobal('fetch', fetchMock)
  const gif = await findGif('house-test', 'KEY')
  expect(gif).toEqual({ url: 'https://media.giphy.com/x.gif', page: 'https://giphy.com/gifs/x', title: 'a house' })
  const asked = String((fetchMock.mock.calls[0] as unknown[])[0])
  expect(asked).toContain('api_key=KEY')
  expect(asked).toContain('rating=g')
  await findGif('house-test', 'KEY')
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it('takes no GIF that is not served over https, and nothing without a key', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ data: [{ images: { fixed_height: { url: 'http://x.test/a.gif' } } }] }))))
  expect(await findGif('plain-test', 'KEY')).toBeNull()
  expect(await findGif('other-test', '')).toBeNull()
})

it('reads the key from the unlocked vault only', () => {
  useSecrets.setState({ accounts: null })
  expect(giphyKey()).toBe('')
  useSecrets.setState({ accounts: [{ id: 'g', platform: 'giphy', label: 'giphy', fields: { key: ' K123 ' } }] })
  expect(giphyKey()).toBe('K123')
})
