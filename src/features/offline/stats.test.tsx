import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { alive } from '../../shared/library/store'
import { useRecordings, type Recording } from '../../shared/recording/store'
import { useVocabulary } from '../../shared/vocabulary/store'
import { VocabularyPage } from '../vocabulary/VocabularyPage'
import { Recordings } from './Recordings'

vi.mock('../../shared/vocabulary/translate', () => ({ translatePending: async () => {}, retry: async () => {}, useTranslating: Object.assign(() => null, { setState: () => {} }) }))
vi.mock('../../shared/recording/files', async (original) => ({ ...(await original<object>()), recordedSound: async () => new Blob(['sound']) }))

const lines = [
  { start: 3, end: 6, text: 'Die Wahl in der Stadt' },
  { start: 20, end: 23, text: 'Nach der Wahl' },
]
const recording: Recording = { id: 'r1', track: { id: 'dlf', title: 'Dlf', url: 'https://x.test/live.mp3', live: true }, at: 0, language: 'de', seconds: 60, starts: [0], type: 'audio/mpeg', capture: 'done', text: 'done', written: 1 }
const played = vi.fn()

beforeEach(() => {
  window.location.hash = '#offline'
  played.mockClear()
  usePrefs.setState({ lang: 'en' })
  useVocabulary.setState({ words: {}, pair: ['de', 'es'] })
  useRecordings.setState({ items: { r1: recording }, lines: { r1: lines }, load: async () => {} })
  URL.createObjectURL = () => 'blob:sound'
  URL.revokeObjectURL = () => {}
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    played(this.src, this.currentTime)
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

const open = async () => {
  render(<Recordings />)
  await userEvent.click(screen.getByRole('button', { name: 'Word statistics: Dlf' }))
}

it('charts the words said most, as bars or slices, as many as chosen', async () => {
  await open()
  const bars = screen.getByRole('list', { name: 'Most used words' })
  expect(within(bars).getAllByRole('button').map((b) => b.textContent)).toEqual(['Wahl2', 'Stadt1'])
  expect(screen.getByLabelText('How many')).toHaveValue('10')
  await userEvent.selectOptions(screen.getByLabelText('Chart'), 'slices')
  expect(screen.getByRole('img', { name: 'Most used words' }).querySelectorAll('path, circle')).toHaveLength(2)
  expect(screen.getByRole('button', { name: /Wahl.*67 %/ })).toBeInTheDocument()
})

it('shows where a chosen word is said, plays that piece and keeps it as vocabulary', async () => {
  await open()
  await userEvent.click(screen.getByRole('button', { name: /^Wahl/ }))
  expect(screen.getAllByText('Wahl', { selector: 'mark' })).toHaveLength(2)
  await userEvent.click(screen.getByRole('button', { name: 'Play from 0:20' }))
  await vi.waitFor(() => expect(played).toHaveBeenCalledWith('blob:sound', expect.closeTo(19.8, 1)))
  await userEvent.click(screen.getByRole('button', { name: 'Add “Wahl” to the vocabulary' }))
  expect(alive(useVocabulary.getState().words)[0]).toMatchObject({ word: 'Wahl', lang: 'de', line: 'Nach der Wahl', start: 20, source: { title: 'Dlf' } })
})

it('offers no statistics for a recording without text', () => {
  useRecordings.setState({ items: { r1: { ...recording, text: 'on', written: 0 } } })
  render(<Recordings />)
  expect(screen.queryByRole('button', { name: 'Word statistics: Dlf' })).not.toBeInTheDocument()
})

it('is pointed out when reached from the vocabulary', () => {
  render(<><VocabularyPage /><Recordings /></>)
  expect(screen.getByRole('link', { name: 'Word statistics of saved transcripts' })).toHaveAttribute('href', '#offline/stats')
  expect(screen.getByRole('button', { name: 'Word statistics: Dlf' })).not.toHaveClass('is-pointed')
})

it('colours the statistics button on that way in', () => {
  window.location.hash = '#offline/stats'
  render(<Recordings />)
  expect(screen.getByRole('button', { name: 'Word statistics: Dlf' })).toHaveClass('is-pointed')
})
