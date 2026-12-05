import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { SavedTranscript } from '../recording/SavedTranscript'
import { useRecordings } from '../recording/store'
import { YouTubeVideo } from '../youtube/YouTubeVideo'
import { act } from '@testing-library/react'

beforeEach(() => usePrefs.setState({ lang: 'en', textZoom: 1 }))

it('makes a saved transcript larger and smaller, within limits, and remembers it', async () => {
  useRecordings.setState({ items: { a: { id: 'a', track: { id: 'x', title: 'X', url: 'https://x.test', live: true }, at: 0, language: 'de', capture: 'done', text: 'done', seconds: 5, size: 1 } as never }, lines: { a: [{ start: 0, end: 4, text: 'Hallo' }] } })
  render(<SavedTranscript id="a" />)
  const text = () => screen.getByRole('list')
  await userEvent.click(screen.getByRole('button', { name: 'Larger text' }))
  expect(text().style.getPropertyValue('--zoom')).toBe('1.2')
  expect(usePrefs.getState().textZoom).toBe(1.2)
  for (let i = 0; i < 20; i++) await userEvent.click(screen.getByRole('button', { name: 'Larger text' }))
  expect(usePrefs.getState().textZoom).toBe(3)
  expect(screen.getByRole('button', { name: 'Larger text' })).toBeDisabled()
  for (let i = 0; i < 20; i++) await userEvent.click(screen.getByRole('button', { name: 'Smaller text' }))
  expect(usePrefs.getState().textZoom).toBe(0.8)
})

it('zooms the subtitles of a YouTube video too', async () => {
  render(<YouTubeVideo videoId="abcdefghijk" title="Talk" />)
  const frame = document.querySelector('iframe')!
  const post = vi.spyOn(frame.contentWindow!, 'postMessage').mockImplementation(() => {})
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source: frame.contentWindow, data: JSON.stringify({ event: 'infoDelivery', info: { currentTime: 1, duration: 60, playerState: 1 } }) }))
    window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source: frame.contentWindow, data: JSON.stringify({ event: 'apiInfoDelivery', info: { captions: { tracklist: [{ languageCode: 'de', displayName: 'Deutsch' }] } } }) }))
  })
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Subtitles' }), 'de')
  await userEvent.click(screen.getByRole('button', { name: 'Larger text' }))
  await userEvent.click(screen.getByRole('button', { name: 'Larger text' }))
  expect(post.mock.calls.map(([m]) => String(m)).join()).toContain('["captions","fontSize",1]')
})

it('folds the settings of a saved transcript away too', async () => {
  usePrefs.setState({ transcriptSettings: true })
  useRecordings.setState({ items: { a: { id: 'a', track: { id: 'x', title: 'X', url: 'https://x.test', live: true }, at: 0, language: 'de', capture: 'done', text: 'done', seconds: 5, size: 1 } as never }, lines: { a: [{ start: 0, end: 4, text: 'Hallo' }] } })
  render(<SavedTranscript id="a" />)
  await userEvent.click(screen.getByRole('button', { name: 'Hide settings' }))
  expect(screen.queryByRole('button', { name: 'Larger text' })).not.toBeInTheDocument()
  expect(screen.getByRole('list')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Show settings' }))
  expect(screen.getByRole('button', { name: 'Larger text' })).toBeInTheDocument()
})
