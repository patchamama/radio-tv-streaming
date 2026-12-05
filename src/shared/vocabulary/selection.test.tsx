import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { alive } from '../library/store'
import { SavedTranscript } from '../recording/SavedTranscript'
import { useRecordings } from '../recording/store'
import { usePicking, useVocabulary } from './store'

vi.mock('../speech/translator', () => ({ createTranslator: () => ({ load: async () => {}, translate: async (t: string) => t, close: () => {} }) }))
vi.mock('./clips', async (original) => ({ ...(await original<object>()), keepClip: async () => {} }))

const recording = { id: 's', track: { id: 'dlf', title: 'Dlf', url: 'https://x.test/live.mp3', live: true }, at: 0, language: 'de', capture: 'done' as const, text: 'done' as const, seconds: 90, starts: [0], type: 'audio/mpeg', written: 1 }
const lines = [{ start: 3, end: 6, text: 'Das Haus ist groß' }]

beforeEach(() => {
  usePrefs.setState({ lang: 'en', transcriptSettings: true })
  useVocabulary.setState({ words: {}, pair: ['de', 'es'] })
  usePicking.setState({ on: true })
  useRecordings.setState({ items: { s: recording }, lines: { s: lines }, load: async () => {} })
  window.getSelection()!.removeAllRanges()
})

const select = (word: string) => act(() => {
  const range = document.createRange()
  range.selectNodeContents(screen.getByText(word, { selector: '[data-word]' }))
  window.getSelection()!.removeAllRanges()
  window.getSelection()!.addRange(range)
  document.dispatchEvent(new Event('selectionchange'))
})
const release = (pointerType: string) => act(() => void document.dispatchEvent(Object.assign(new Event('pointerup'), { pointerType })))
const kept = () => alive(useVocabulary.getState().words).map((e) => e.word).sort()

it('adds each word selected with the mouse, one after another', async () => {
  render(<SavedTranscript id="s" />)
  await userEvent.click(screen.getByText('Haus'))
  select('ist')
  release('mouse')
  select('groß')
  release('mouse')
  expect(kept()).toEqual(['Haus', 'groß', 'ist'])
  expect(window.getSelection()!.toString()).toBe('')
})

it('does not also add the word under the pointer when the release of a selection ends in a click', () => {
  render(<SavedTranscript id="s" />)
  select('Haus')
  release('mouse')
  act(() => void screen.getByText('groß', { selector: '[data-word]' }).click())
  expect(kept()).toEqual(['Haus'])
})

it('offers a button next to a selection made by touch', async () => {
  render(<SavedTranscript id="s" />)
  select('ist')
  release('touch')
  expect(kept()).toEqual([])
  const add = screen.getByRole('button', { name: 'Add “ist”' })
  expect(add).toHaveClass('vocabulary-float')
  await userEvent.click(add)
  expect(kept()).toEqual(['ist'])
})

it('ignores a selection that runs out of its line', () => {
  useRecordings.setState({ lines: { s: [...lines, { start: 9, end: 10, text: 'Ja' }] } })
  render(<SavedTranscript id="s" />)
  act(() => {
    const from = screen.getByText('groß', { selector: '[data-word]' }).firstChild!
    const to = screen.getByText('Ja', { selector: '[data-word]' }).firstChild!
    window.getSelection()!.setBaseAndExtent(from, 0, to, 2)
    document.dispatchEvent(new Event('selectionchange'))
  })
  release('mouse')
  expect(kept()).toEqual([])
  expect(screen.queryByRole('button', { name: /^Add/ })).not.toBeInTheDocument()
})
