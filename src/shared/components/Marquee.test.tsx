import { render } from '@testing-library/react'
import { Marquee } from './Marquee'

const width = (scroll: number, client: number) => {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scroll)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(client)
}

it('moves a title only when it does not fit, keeping a single copy of the text', () => {
  width(500, 200)
  const { container } = render(<Marquee text="A very long headline" />)
  expect(container.querySelector('.marquee-moving')).toHaveTextContent('A very long headline')
  expect(container.textContent).toBe('A very long headline')
})

it('keeps a short title still', () => {
  width(100, 200)
  const { container } = render(<Marquee text="Short" />)
  expect(container.querySelector('.marquee-moving')).toBeNull()
})
