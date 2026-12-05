import { act, fireEvent, render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { Patience } from './Patience'

beforeEach(() => {
  vi.useFakeTimers()
  usePrefs.setState({ lang: 'en', waitArt: true })
})
afterEach(() => vi.useRealTimers())

const shown = () => screen.queryByRole('img', { name: /snail/i })
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

it('shows a drawing in the middle of the screen once a wait lasts, and can be waved away', () => {
  render(<Patience label="Loading the model" />)
  expect(shown()).not.toBeInTheDocument()
  wait(1000)
  expect(shown()).toBeInTheDocument()
  expect(screen.getByText('Loading the model')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(shown()).not.toBeInTheDocument()
})

it('stays away when switched off', () => {
  usePrefs.setState({ waitArt: false })
  render(<Patience label="Loading the model" />)
  wait(5000)
  expect(shown()).not.toBeInTheDocument()
})
