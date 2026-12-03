import { render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { ItemCard } from './ItemCard'

const base = { id: '1', sourceId: 's', title: 'Heute', link: 'https://x.test/n', summary: 'Text' }

beforeEach(() => usePrefs.setState({ lang: 'en' }))

it('offers a text icon that opens the article in the browser, and no play without media', () => {
  render(<ItemCard item={base} sourceName="S" />)
  const link = screen.getByRole('link', { name: 'Read: Heute' })
  expect(link).toHaveAttribute('href', 'https://x.test/n')
  expect(link).toHaveAttribute('target', '_blank')
  expect(link.querySelector('svg')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Listen|Watch/ })).not.toBeInTheDocument()
})

it('shows no text icon when there is no article', () => {
  render(<ItemCard item={{ ...base, link: '', audioUrl: 'https://x.test/a.mp3' }} sourceName="S" />)
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Listen to Heute' })).toBeInTheDocument()
})
