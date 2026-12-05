import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { NewsTicker } from './NewsTicker'

const sources = [{ id: 'n', name: 'Tagesschau', kind: 'news', edition: 'de', category: 'news', url: 'https://x.test/de', homepage: 'https://x.test/' }]
const items = Array.from({ length: 30 }, (_, n) => ({ id: `n${n}`, sourceId: 'n', title: `Meldung ${n + 1}`, summary: n === 0 ? '' : `Mehr zu ${n + 1}`, link: n === 2 ? 'javascript:alert(1)' : `https://x.test/${n + 1}`, date: new Date(Date.UTC(2026, 0, 30 - n)).toISOString() }))

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NewsTicker track={{ id: 't', title: 't', url: 'https://x.test/other', live: true }} />
    </QueryClientProvider>,
  )

beforeEach(() => {
  usePrefs.setState({ lang: 'en', edition: 'de', ticker: true, tickerSpeed: 'normal' })
  vi.stubGlobal('fetch', vi.fn(async (input: string) => {
    const name = String(input).split('/').pop()!.split('?')[0]
    return new Response(JSON.stringify(name === 'sources.json' ? sources : { items }))
  }))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const open = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'All headlines' }))
  return screen.getByRole('dialog', { name: 'All headlines' })
}
const headline = (box: HTMLElement, n: number) => within(box).getByRole('button', { name: new RegExp(`^Meldung ${n}\\b`) })

it('shows the button for all headlines every now and then', async () => {
  vi.useFakeTimers()
  show()
  await act(() => vi.advanceTimersByTimeAsync(100))
  const button = () => screen.getByRole('button', { name: 'All headlines' })
  expect(button()).not.toHaveClass('is-away')
  await act(() => vi.advanceTimersByTimeAsync(16_000))
  expect(button()).toHaveClass('is-away')
  await act(() => vi.advanceTimersByTimeAsync(40_000))
  expect(button()).not.toHaveClass('is-away')
})

it('lists every headline in a window, not only those running', async () => {
  show()
  const box = await open()
  expect(within(box).getAllByRole('listitem')).toHaveLength(30)
  await userEvent.type(within(box).getByRole('searchbox'), 'Meldung 30')
  expect(within(box).getAllByRole('listitem')).toHaveLength(1)
})

it('unfolds a headline to tell more and to open the news', async () => {
  show()
  const box = await open()
  expect(within(box).queryByText('Mehr zu 2')).not.toBeInTheDocument()
  await userEvent.click(headline(box, 2))
  expect(within(box).getByText('Mehr zu 2')).toBeInTheDocument()
  expect(within(box).getByRole('link', { name: 'Open the news' })).toHaveAttribute('href', 'https://x.test/2')
  await userEvent.click(headline(box, 1))
  expect(within(box).queryByText('Mehr zu 2')).not.toBeInTheDocument()
  expect(within(box).getByText('This news brings no summary.')).toBeInTheDocument()
  await userEvent.click(headline(box, 3))
  expect(within(box).queryByRole('link', { name: 'Open the news' })).not.toBeInTheDocument()
})

it('moves between headlines with the arrows and closes with Escape', async () => {
  show()
  const box = await open()
  headline(box, 1).focus()
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}')
  expect(headline(box, 2)).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog', { name: 'All headlines' })).not.toBeInTheDocument()
})
