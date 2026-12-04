import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { YouTubeVideo } from './YouTubeVideo'

const setup = () => {
  render(<YouTubeVideo videoId="abcdefghijk" title="Lesson" />)
  const frame = screen.getByTitle('Lesson') as HTMLIFrameElement
  const post = vi.spyOn(frame.contentWindow!, 'postMessage').mockImplementation(() => {})
  const says = (info: object, origin = 'https://www.youtube-nocookie.com') =>
    act(() => {
      window.dispatchEvent(new MessageEvent('message', { origin, source: frame.contentWindow, data: JSON.stringify({ event: 'infoDelivery', info }) }))
    })
  const commands = () => post.mock.calls.map(([m]) => JSON.parse(m as string)).filter((m) => m.event === 'command')
  return { frame, post, says, commands }
}

beforeEach(() => usePrefs.setState({ lang: 'en' }))

it('asks the player to report, and talks only to YouTube', () => {
  const { frame, post } = setup()
  expect(frame.src).toContain('https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&enablejsapi=1')
  fireEvent.load(frame)
  expect(post).toHaveBeenCalledWith(expect.stringContaining('"listening"'), 'https://www.youtube-nocookie.com')
})

it('shows a playback bar with the time and moves in the video', async () => {
  const { says, commands } = setup()
  expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  says({ currentTime: 65.4, duration: 3600, playerState: 1 })
  expect(screen.getByText('1:05 / 1:00:00')).toBeInTheDocument()
  fireEvent.change(screen.getByRole('slider', { name: 'Position' }), { target: { value: '120' } })
  expect(commands().at(-1)).toMatchObject({ func: 'seekTo', args: [120, true] })
  await userEvent.click(screen.getByRole('button', { name: 'Pause' }))
  expect(commands().at(-1)).toMatchObject({ func: 'pauseVideo' })
})

it('ignores messages from other origins', () => {
  const { says } = setup()
  says({ currentTime: 1, duration: 10 }, 'https://evil.test')
  expect(screen.queryByRole('slider')).not.toBeInTheDocument()
})

it('offers subtitles only when the video has them', async () => {
  const { says, commands } = setup()
  says({ currentTime: 1, duration: 10 })
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  says({ captions: { tracklist: [{ languageCode: 'de', displayName: 'German' }, { languageCode: 'en', displayName: 'English' }] } })
  const select = screen.getByRole('combobox', { name: 'Subtitles' })
  await userEvent.selectOptions(select, 'German')
  expect(commands().slice(-2)).toMatchObject([{ func: 'loadModule', args: ['captions'] }, { func: 'setOption', args: ['captions', 'track', { languageCode: 'de' }] }])
  await userEvent.selectOptions(select, 'Off')
  expect(commands().at(-1)).toMatchObject({ func: 'unloadModule', args: ['captions'] })
})

it('asks again for the chosen subtitles after going full screen or changing size', async () => {
  const { says, commands } = setup()
  says({ currentTime: 1, duration: 10, captions: { tracklist: [{ languageCode: 'de', displayName: 'German' }] } })
  const again = () => commands().filter((c) => c.func === 'setOption').length
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Subtitles' }), 'German')
  expect(again()).toBe(1)
  act(() => void document.dispatchEvent(new Event('fullscreenchange')))
  await waitFor(() => expect(again()).toBe(2))
  await userEvent.click(screen.getByRole('button', { name: 'Large' }))
  await waitFor(() => expect(again()).toBe(3))
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Subtitles' }), 'Off')
  act(() => void document.dispatchEvent(new Event('fullscreenchange')))
  await new Promise((done) => setTimeout(done, 900))
  expect(again()).toBe(3)
})
