import { fireEvent, render } from '@testing-library/react'
import type { Source } from '../types'
import { SourceCard } from './SourceCard'

const source: Source = { id: 'x', name: 'Radio X', kind: 'radio', edition: 'de', category: 'news', url: 'https://x.test/s', homepage: 'https://x.test/', logo: 'https://x.test/logo.png' }

it('shows the channel logo', () => {
  const { container } = render(<SourceCard source={source} />)
  expect(container.querySelector('img')).toHaveAttribute('src', source.logo)
})

it('falls back to the initial when there is no logo or it fails to load', () => {
  const { container, rerender } = render(<SourceCard source={{ ...source, logo: undefined }} />)
  expect(container.querySelector('img')).not.toBeInTheDocument()
  expect(container).toHaveTextContent('R')
  rerender(<SourceCard source={source} />)
  fireEvent.error(container.querySelector('img')!)
  expect(container.querySelector('img')).not.toBeInTheDocument()
})
