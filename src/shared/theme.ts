export const PALETTES = ['ocean', 'forest', 'sunset', 'grape', 'rose', 'graphite'] as const
export const MODES = ['system', 'light', 'dark'] as const
export type Palette = (typeof PALETTES)[number]
export type Mode = (typeof MODES)[number]

const prefersDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false

export function applyTheme(palette: Palette, mode: Mode) {
  const root = document.documentElement
  root.dataset.palette = palette
  const dark = mode === 'dark' || (mode === 'system' && prefersDark())
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
  const accent = getComputedStyle(root).getPropertyValue('--accent').trim()
  if (accent) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', accent)
}
