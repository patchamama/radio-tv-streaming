import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { useHistory } from '../../shared/history/store'
import { usePrefs } from '../../shared/i18n/prefs'
import { usePlayer } from '../../shared/player/store'

const at = (value: string) => new Date(value).getTime()

beforeEach(() => {
  window.location.hash = 'radio'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async () => new Response('[]')))
  useHistory.setState({
    entries: [
      { at: at('2026-12-04T21:15:00'), track: { id: 'yt', title: 'Evening video', url: 'https://www.youtube.com/watch?v=abcdefghijk', live: false, page: true }, videoId: 'abcdefghijk' },
      { at: at('2026-12-04T08:05:00'), track: { id: 'dlf', title: 'Morning radio', url: 'https://x.test/dlf', live: true } },
      { at: at('2026-12-03T19:00:00'), track: { id: 'old', title: 'Yesterday show', url: 'https://x.test/old', live: false } },
    ],
  })
})
afterEach(() => vi.unstubAllGlobals())

it('opens from its icon and lists each day with the hour', async () => {
  render(<App />)
  await userEvent.click(screen.getByRole('link', { name: 'History' }))
  const days = await screen.findAllByRole('list', { name: /2026/ })
  expect(days.map((d) => d.getAttribute('aria-label'))).toEqual(['Friday, December 4, 2026', 'Thursday, December 3, 2026'])
  expect(within(days[0]).getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual(['Evening video', 'Morning radio'])
  expect(within(days[0]).getByText(/08:05/)).toBeInTheDocument()
})

it('plays again, removes one line and clears everything after asking', async () => {
  window.location.hash = 'history'
  render(<App />)
  await userEvent.click(screen.getByRole('button', { name: 'Play Morning radio' }))
  expect(usePlayer.getState().track?.id).toBe('dlf')
  await userEvent.click(screen.getByRole('button', { name: 'Play Evening video' }))
  expect(document.querySelector('iframe[src*="embed/abcdefghijk"]')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Delete: Yesterday show' }))
  expect(screen.queryByRole('heading', { name: 'Yesterday show' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Clear history' }))
  expect(useHistory.getState().entries.length).toBeGreaterThan(0)
  await userEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }))
  expect(useHistory.getState().entries).toHaveLength(0)
})
