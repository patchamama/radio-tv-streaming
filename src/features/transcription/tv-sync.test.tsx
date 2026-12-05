import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { playerElement } from '../../shared/player/element'
import { usePlayer } from '../../shared/player/store'
import { createAudioFeed, useStreamAudio } from '../../shared/player/stream-audio'
import { useRecordings } from '../../shared/recording/store'
import { TranscriptPanel } from './TranscriptPanel'

vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async () => 'wasm', recognize: async () => 'Guten Abend', recognizeTimed: async () => [], close: () => {} }),
}))

const tv = { id: 'ts24', title: 'tagesschau24', url: 'https://tv.test/live.m3u8', live: true, video: true }
let element: HTMLVideoElement
let paused: boolean

beforeEach(() => {
  usePrefs.setState({ lang: 'en', model: 'tiny', syncText: true, syncExtra: 0 })
  element = document.createElement('video')
  paused = false
  Object.defineProperty(element, 'currentTime', { configurable: true, value: 100 })
  Object.defineProperty(element, 'paused', { configurable: true, get: () => paused })
  element.pause = () => void (paused = true)
  element.play = async () => void (paused = false)
  playerElement.current = element
  const feed = createAudioFeed(async () => new Float32Array([0.5]))
  feed.init(new Uint8Array([1]))
  useStreamAudio.setState({ feed })
})
afterEach(() => useStreamAudio.setState({ feed: null }))

it('holds the picture until the text of what comes next is written, then lets both run', async () => {
  render(<TranscriptPanel track={tv} />)
  expect(screen.getByRole('checkbox', { name: 'Hold the picture so the text keeps up' })).toBeChecked()
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await act(() => new Promise((r) => setTimeout(r, 600)))
  expect(paused).toBe(true)
  const { feed } = useStreamAudio.getState()
  await act(async () => {
    for (let n = 0; n < 6; n++) feed!.append(n, 100 + n * 4, 4, new Uint8Array([n]))
    await new Promise((r) => setTimeout(r, 600))
  })
  expect(paused).toBe(false)
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})

it('does not take its own waiting for a pause that asks to go on saving', async () => {
  const start = vi.fn(() => '')
  useRecordings.setState({ start })
  usePlayer.setState({ track: tv, sounding: true })
  element.pause = () => {
    paused = true
    queueMicrotask(() => usePlayer.setState({ sounding: false }))
  }
  render(<TranscriptPanel track={tv} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await act(() => new Promise((r) => setTimeout(r, 600)))
  expect(paused).toBe(true)
  expect(start).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})

it('lets the picture go when the transcription is stopped', async () => {
  render(<TranscriptPanel track={tv} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await act(() => new Promise((r) => setTimeout(r, 600)))
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
  expect(paused).toBe(false)
})

it('is not offered where the player does not hand out the sound of the picture', () => {
  useStreamAudio.setState({ feed: null })
  render(<TranscriptPanel track={tv} />)
  expect(screen.queryByRole('checkbox', { name: /Hold the picture/ })).not.toBeInTheDocument()
})
