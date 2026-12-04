import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LoadMore } from './LoadMore'

let see: (visible: boolean) => void = () => {}
const stub = () => vi.stubGlobal('IntersectionObserver', class {
  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    see = (isIntersecting) => callback([{ isIntersecting }])
  }
  observe() {}
  disconnect() {}
})
afterEach(() => vi.unstubAllGlobals())

it('loads more by itself once the end of the list comes near', () => {
  stub()
  const more = vi.fn()
  render(<LoadMore onMore={more} />)
  act(() => see(false))
  expect(more).not.toHaveBeenCalled()
  act(() => see(true))
  expect(more).toHaveBeenCalledTimes(1)
})

it('waits while loading, and keeps a button for browsers that cannot tell', async () => {
  stub()
  see = () => {}
  const more = vi.fn()
  const view = render(<LoadMore onMore={more} busy />)
  act(() => see(true))
  expect(more).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
  view.rerender(<LoadMore onMore={more} />)
  await userEvent.click(screen.getByRole('button', { name: /./ }))
  expect(more).toHaveBeenCalledTimes(1)
})
