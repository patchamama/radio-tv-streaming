import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { Sizeable } from './Sizeable'

beforeEach(() => usePrefs.setState({ lang: 'en' }))

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

it('goes large, back to normal or minimized without remounting the video', async () => {
  render(<Sizeable title="Film"><iframe title="Film" /></Sizeable>)
  const frame = screen.getByTitle('Film', { exact: true })
  const box = () => screen.getByRole('group', { name: 'Film' })
  expect(box()).toHaveClass('size-normal')
  expect(screen.queryByRole('button', { name: 'Normal size' })).not.toBeInTheDocument()
  await click('Large')
  expect(box()).toHaveClass('size-large')
  await userEvent.keyboard('{Escape}')
  expect(box()).toHaveClass('size-normal')
  await click('Minimize')
  expect(box()).toHaveClass('size-mini')
  await click('Normal size')
  expect(box()).toHaveClass('size-normal')
  expect(screen.getByTitle('Film', { exact: true })).toBe(frame)
  expect(screen.queryByRole('button', { name: /Close/ })).not.toBeInTheDocument()
})

it('can close the video', async () => {
  const close = vi.fn()
  render(<Sizeable title="Film" onClose={close}><p>v</p></Sizeable>)
  await click('Close: Film')
  expect(close).toHaveBeenCalled()
})
