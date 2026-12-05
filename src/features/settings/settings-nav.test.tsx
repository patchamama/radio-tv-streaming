import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { SettingsPage } from './SettingsPage'

const page = () => render(<QueryClientProvider client={new QueryClient()}><SettingsPage /></QueryClientProvider>)
beforeEach(() => usePrefs.setState({ lang: 'en', display: 'both' }))

it('begins with links that lead to every section', async () => {
  const reached: string[] = []
  Element.prototype.scrollIntoView = function (this: Element) {
    reached.push(this.querySelector('h3')!.textContent!)
  }
  page()
  const links = within(screen.getByRole('navigation', { name: 'Sections of the settings' })).getAllByRole('button')
  const headings = screen.getAllByRole('heading', { level: 3 })
  expect(links).toHaveLength(headings.length)
  await userEvent.click(screen.getByRole('button', { name: 'Go to Transcription' }))
  expect(reached).toEqual(['Transcription'])
  expect(screen.getByRole('heading', { name: 'Transcription' })).toHaveFocus()
})

it('fills the screen and goes back, also with Escape', async () => {
  page()
  const box = screen.getByRole('navigation', { name: 'Sections of the settings' }).parentElement!.parentElement!
  expect(box).not.toHaveClass('settings-max')
  await userEvent.click(screen.getByRole('button', { name: 'Full screen' }))
  expect(box).toHaveClass('settings-max')
  await userEvent.keyboard('{Escape}')
  expect(box).not.toHaveClass('settings-max')
  await userEvent.click(screen.getByRole('button', { name: 'Full screen' }))
  await userEvent.click(screen.getByRole('button', { name: 'Leave full screen' }))
  expect(box).not.toHaveClass('settings-max')
})
