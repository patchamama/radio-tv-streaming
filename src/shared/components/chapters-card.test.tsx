import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { ItemCard } from './ItemCard'

const item = { id: 'v', sourceId: 's', title: 'Lesson', link: 'https://www.youtube.com/watch?v=abcdefghijk', summary: '', videoId: 'abcdefghijk' }
const chapters = [{ time: 0, title: 'Intro' }, { time: 135, title: 'Passiv' }]

beforeEach(() => usePrefs.setState({ lang: 'en' }))

it('shows the index of a video behind an icon and moves to the chosen time', async () => {
  render(<ul><ItemCard item={{ ...item, chapters }} sourceName="S" /></ul>)
  expect(screen.queryByRole('button', { name: /Passiv/ })).not.toBeInTheDocument()
  const toggle = screen.getByRole('button', { name: 'Index: Lesson' })
  await userEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await userEvent.click(screen.getByRole('button', { name: '2:15 Passiv' }))
  const frame = screen.getByTitle('Lesson') as HTMLIFrameElement
  expect(frame.src).toContain('&start=135')
  const post = vi.spyOn(frame.contentWindow!, 'postMessage').mockImplementation(() => {})
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source: frame.contentWindow, data: JSON.stringify({ event: 'infoDelivery', info: { currentTime: 140, duration: 600 } }) }))
  })
  expect(screen.getByRole('button', { name: '2:15 Passiv' })).toHaveAttribute('aria-current', 'true')
  await userEvent.click(screen.getByRole('button', { name: '0:00 Intro' }))
  expect(post.mock.calls.map(([m]) => String(m)).join()).toContain('"func":"seekTo","args":[0,true]')
  expect(frame.src).toContain('&start=135')
})

it('offers no index without times', () => {
  render(<ul><ItemCard item={item} sourceName="S" /></ul>)
  expect(screen.queryByRole('button', { name: /Index/ })).not.toBeInTheDocument()
})
