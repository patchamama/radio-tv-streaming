import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { ModelTest } from './ModelTest'

let now = 0
const costs: Record<string, number> = { tiny: 2_000, base: 5_000, small: 40_000 }
const heard: number[] = []
let read = 0
vi.mock('../../shared/speech/engine', () => ({
  createEngine: () => {
    let name = ''
    return {
      load: async (repo: string) => {
        name = repo.split('-').pop()!.replace('_timestamped', '')
        return 'webgpu'
      },
      recognize: async (audio: Float32Array) => {
        // The warm-up is short and not counted.
        if (audio.length > 32_000) {
          heard.push(audio.length / 16_000)
          now += costs[name]
        } else now += 90_000
        return `Text von ${name}`
      },
      close: () => {},
    }
  },
}))
vi.mock('../../shared/speech/sources', () => ({
  streamChunks: async function* () {
    read++
    for (let i = 0; i < 5; i++) yield { audio: new Float32Array(10 * 16_000).fill(0.5), start: i * 10, end: i * 10 + 10 }
  },
}))

beforeEach(() => {
  now = read = 0
  heard.length = 0
  usePrefs.setState({ lang: 'en', model: 'small' })
  vi.spyOn(performance, 'now').mockImplementation(() => now)
})
afterEach(() => vi.restoreAllMocks())

const row = (name: string) => within(screen.getByRole('listitem', { name }))

it('has each model write the same sound, tells how fast it was and lets one be chosen', async () => {
  render(<ModelTest />)
  await userEvent.click(row('Whisper base').getByRole('button', { name: 'Test Whisper base' }))
  expect(await row('Whisper base').findByText(/4× faster than the sound/)).toBeInTheDocument()
  expect(row('Whisper base').getByText('Text von base')).toBeInTheDocument()
  await userEvent.click(row('Whisper small').getByRole('button', { name: 'Test Whisper small' }))
  expect(await row('Whisper small').findByText(/Too slow for live sound/)).toBeInTheDocument()
  expect(heard).toEqual([20, 20])
  expect(read).toBe(1)
  expect(screen.getByText('Recommended for this device: Whisper base')).toBeInTheDocument()
  await userEvent.click(row('Whisper base').getByRole('button', { name: 'Use Whisper base' }))
  expect(usePrefs.getState().model).toBe('base')
})
