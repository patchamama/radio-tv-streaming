import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { CHANGES, changesSince } from './changes'
import { History } from './History'
import { SEEN, WhatsNew } from './WhatsNew'

beforeEach(() => {
  localStorage.clear()
  usePrefs.setState({ lang: 'es' })
})

it('documents the version being built, every entry in the three languages, newest first', () => {
  expect(CHANGES[0].version).toBe(__APP_VERSION__)
  for (const c of CHANGES) for (const lang of ['es', 'en', 'de'] as const) expect(c[lang]).toBeTruthy()
  const sorted = [...CHANGES].sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }))
  expect(CHANGES).toEqual(sorted)
})

it('picks what came after one version, up to another', () => {
  expect(changesSince('2.44.0', '2.46.0').map((c) => c.version)).toEqual(['2.46.0', '2.45.0'])
  expect(changesSince(null, '2.46.0').map((c) => c.version)).toEqual(['2.46.0'])
})

it('shows once after an update what came since the version used before, in the language of the app', async () => {
  localStorage.setItem(SEEN, '2.44.0')
  const first = render(<WhatsNew returning />)
  expect(screen.getByRole('dialog', { name: 'Novedades' })).toHaveTextContent('2.45.0')
  expect(screen.getByRole('dialog')).not.toHaveTextContent('2.44.0:')
  expect(screen.getByRole('dialog')).toHaveTextContent(CHANGES[0].es)
  await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
  expect(localStorage.getItem(SEEN)).toBe(__APP_VERSION__)
  first.unmount()
  render(<WhatsNew returning />)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('greets a first visit with nothing, and someone who used it before with the latest changes', () => {
  const view = render(<WhatsNew returning={false} />)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(localStorage.getItem(SEEN)).toBe(__APP_VERSION__)
  view.unmount()
  localStorage.clear()
  render(<WhatsNew returning />)
  expect(screen.getByRole('dialog')).toHaveTextContent(CHANGES[0].es)
})

it('lets the whole history be unfolded', async () => {
  render(<History />)
  expect(screen.queryByText(CHANGES[3].es)).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Historial de mejoras' }))
  expect(screen.getByText(CHANGES[3].es)).toBeInTheDocument()
})
