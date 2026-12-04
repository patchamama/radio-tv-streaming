import { parseSourceLink, sourceLink } from './source-link'

const token = 'github_pat_ABCDEFGHIJ1234567890'

it('writes an app address that carries the repository, and the token only when given', () => {
  expect(sourceLink({ repo: 'me/audio', name: 'Audio' })).toBe('https://patchamama.github.io/radio-tv-streaming/#add-source?repo=me%2Faudio&name=Audio')
  expect(sourceLink({ repo: 'me/audio', token })).toContain(`token=${token}`)
})

it.each([
  [sourceLink({ repo: 'me/audio', name: 'Audio', token }), { repo: 'me/audio', name: 'Audio', token }],
  ['https://github.com/me/audio', { repo: 'me/audio' }],
  ['https://github.com/me/audio.git', { repo: 'me/audio' }],
  ['me/audio', { repo: 'me/audio' }],
])('understands %s', (text, expected) => {
  expect(parseSourceLink(text)).toEqual(expected)
})

it.each(['https://evil.test/x', 'hello world', '#add-source?repo=a/b/../c', '', 'https://patchamama.github.io/radio-tv-streaming/#radio'])('ignores %j', (text) => {
  expect(parseSourceLink(text)).toBeNull()
})

it('drops a token that does not look like one', () => {
  expect(parseSourceLink('#add-source?repo=me/audio&token=<script>')).toEqual({ repo: 'me/audio' })
})
