import { render } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { voicesBefore } from './speakers'
import { Spoken } from './Spoken'
import type { Line } from './session'

const line = (speakers: (number | undefined)[]): Line => ({ start: 0, end: 4, text: speakers.map((_, i) => `w${i}`).join(' '), words: speakers.map((speaker, i) => ({ text: `w${i}`, start: i, end: i + 1, speaker })) })

beforeEach(() => usePrefs.setState({ speakers: true, translateTo: '' }))

it('tells who spoke before each line, only where more than one voice is heard', () => {
  expect(voicesBefore([line([0, 0]), line([0])])).toBeNull()
  expect(voicesBefore([line([0, 1]), line([undefined]), line([0])])).toEqual({ before: [undefined, 1, 1], order: [0, 1] })
})

it('writes a change of voice as dialogue, one voice upright and the other in italics', () => {
  const { container } = render(<Spoken line={line([0, 0, 1, 1, 0])} word={-1} ahead={false} lang="de" before={undefined} order={[0, 1]} />)
  expect(container.textContent).toBe('– w0 w1– w2 w3– w4')
  expect(container.querySelectorAll('br')).toHaveLength(2)
  expect(Array.from(container.querySelectorAll('.voice-2'), (e) => e.textContent)).toEqual(['w2', 'w3'])
})

it('goes on without a dash while the same voice goes on, and stays plain without dialogue', () => {
  expect(render(<Spoken line={line([1, 1])} word={-1} ahead={false} lang="de" before={1} order={[0, 1]} />).container.textContent).toBe('w0 w1')
  const plain = render(<Spoken line={line([0, 1])} word={-1} ahead={false} lang="de" />).container
  expect(plain.textContent).toBe('w0 w1')
  expect(plain.querySelector('[class*=voice-]')).toBeNull()
})

it('writes the third voice in bold and any further one in a colour of its own, counting those heard', () => {
  const { container } = render(<Spoken line={line([4, 7, 2, 9, 5])} word={-1} ahead={false} lang="de" before={undefined} order={[4, 7, 2, 9, 5]} />)
  expect(Array.from(container.querySelectorAll('[data-word]'), (e) => e.className.replace('word', '').trim())).toEqual(['', 'voice-2', 'voice-3', 'voice-4', 'voice-5'])
})
