import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { YouTubeVideo } from './YouTubeVideo'

vi.mock('./useYouTube', () => ({
  useYouTube: () => ({ state: { heard: true, duration: 100, time: 1, playing: true, track: '', tracks: [{ languageCode: 'de', displayName: 'Deutsch' }] }, command: () => {}, listen: () => {}, ready: () => true }),
}))

it('keeps the subtitles on one short line: their size is offered once some are shown, without a name beside it', async () => {
  usePrefs.setState({ lang: 'en', textZoom: 1 })
  render(<YouTubeVideo videoId="abc" title="A video" />)
  expect(screen.queryByRole('group', { name: 'Text size' })).not.toBeInTheDocument()
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Subtitles' }), 'de')
  expect(screen.getByRole('group', { name: 'Text size' })).not.toHaveTextContent('Text size')
})
