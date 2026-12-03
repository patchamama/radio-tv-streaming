import { applyTheme } from './theme'

it('applies palette and mode to the document', () => {
  applyTheme('forest', 'dark')
  expect(document.documentElement.dataset.palette).toBe('forest')
  expect(document.documentElement.classList.contains('dark')).toBe(true)
  applyTheme('ocean', 'light')
  expect(document.documentElement.classList.contains('dark')).toBe(false)
})
