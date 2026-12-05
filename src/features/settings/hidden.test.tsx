import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useHidden } from '../../shared/catalog/hidden'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { SourceCard } from '../../shared/components/SourceCard'
import { usePrefs } from '../../shared/i18n/prefs'
import type { Source } from '../../shared/types'
import { HiddenSection } from './HiddenSection'

const station = (id: string, name: string): Source => ({ id, name, kind: 'radio', edition: 'de', category: 'news', url: `https://x.test/${id}.mp3`, homepage: 'https://x.test', cors: true })
const stations = [station('a', 'Alpha'), station('b', 'Beta')]

function List() {
  const catalog = useCatalog()
  return (
    <>
      <ul>{catalog.data?.map((s) => <SourceCard key={s.id} source={s} />)}</ul>
      <p>{catalog.all?.length} known</p>
    </>
  )
}

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  useHidden.setState({ channels: {} })
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify(stations)))
})
afterEach(() => vi.unstubAllGlobals())

it('hides a channel from the lists and brings it back from the settings', async () => {
  render(<QueryClientProvider client={new QueryClient()}><List /><HiddenSection /></QueryClientProvider>)
  expect(screen.getByText('No channel is hidden.')).toBeInTheDocument()
  await userEvent.click(await screen.findByRole('button', { name: 'Hide channel: Alpha' }))
  expect(screen.queryByRole('heading', { name: 'Alpha' })).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Beta' })).toBeInTheDocument()
  expect(screen.getByText('2 known')).toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('rg-hidden')!).state.channels.a.name).toBe('Alpha')
  await userEvent.click(screen.getByRole('button', { name: 'Show again: Alpha' }))
  expect(screen.getByRole('heading', { name: 'Alpha' })).toBeInTheDocument()
})

it('brings everything back at once', async () => {
  useHidden.setState({ channels: { a: { name: 'Alpha', kind: 'radio', edition: 'de' }, b: { name: 'Beta', kind: 'radio', edition: 'de' } } })
  render(<QueryClientProvider client={new QueryClient()}><List /><HiddenSection /></QueryClientProvider>)
  await userEvent.click(screen.getByRole('button', { name: 'Show all again' }))
  expect(await screen.findByRole('heading', { name: 'Beta' })).toBeInTheDocument()
  expect(screen.getByText('No channel is hidden.')).toBeInTheDocument()
})
