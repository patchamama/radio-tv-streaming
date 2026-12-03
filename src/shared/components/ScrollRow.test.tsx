import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { ScrollRow } from './ScrollRow'

const sizes = (scroll: number, client: number) => {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scroll)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(client)
}

beforeEach(() => usePrefs.setState({ lang: 'en' }))

it('shows no arrows when everything fits', () => {
  sizes(100, 300)
  render(<ScrollRow><button>one</button></ScrollRow>)
  expect(screen.queryByRole('button', { name: /More options/ })).not.toBeInTheDocument()
})

it('points to the hidden options and moves towards them', async () => {
  sizes(900, 300)
  const scrollBy = vi.fn()
  HTMLElement.prototype.scrollBy = scrollBy
  const { container } = render(<ScrollRow><button>one</button></ScrollRow>)
  expect(screen.queryByRole('button', { name: 'More options to the left' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'More options to the right' }))
  expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 210 }))
  const track = container.querySelector('.scroll-track')!
  track.scrollLeft = 600
  fireEvent.scroll(track)
  expect(screen.getByRole('button', { name: 'More options to the left' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'More options to the right' })).not.toBeInTheDocument()
})
