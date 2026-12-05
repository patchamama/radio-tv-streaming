import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { useRecordings, type Recording } from '../../shared/recording/store'
import { Recordings } from './Recordings'

const saved: { name: string; blob: Blob }[] = []
vi.mock('../../shared/save-file', () => ({ saveFile: (name: string, blob: Blob) => saved.push({ name, blob }) }))
vi.mock('../../shared/recording/files', async (original) => ({
  ...(await original<object>()),
  recordedSound: async (_: string, type: string) => new Blob(['sound'], { type }),
  getLines: async () => [{ start: 0, end: 2, text: 'Guten Morgen' }],
}))
let broken = false
vi.mock('./video', () => ({
  makeVideo: async (_: Blob, __: unknown, progress: (v: number) => void) => {
    if (broken) throw new Error('no encoder')
    progress(1)
    return new Blob(['video'], { type: 'video/mp4' })
  },
}))

const recording: Recording = { id: 'r1', track: { id: 'dlf', title: 'Dlf', url: 'https://x.test/live.mp3', live: true }, at: 0, language: 'de', seconds: 60, starts: [0], type: 'audio/mpeg', capture: 'done', text: 'done', written: 1 }
beforeEach(() => {
  saved.length = 0
  broken = false
  usePrefs.setState({ lang: 'en' })
  useRecordings.setState({ items: { r1: recording }, lines: {} })
})

const open = async () => {
  render(<Recordings />)
  await userEvent.click(screen.getByRole('button', { name: 'Download: Dlf' }))
}

it('hands over the sound, the subtitles, those with the highlighted word and a video', async () => {
  await open()
  for (const name of ['Audio', 'Subtitles (.srt)', 'Highlighted words (VLC)', 'Video with cover (.mp4)']) await userEvent.click(screen.getByRole('button', { name }))
  await vi.waitFor(() => expect(saved).toHaveLength(4))
  const names = saved.map((s) => s.name.replace(/^Dlf [\d-]+ \d\d\.\d\d/, '*'))
  expect(names).toEqual(['*.mp3', '*.srt', '*.highlight.srt', '*.mp4'])
  expect(await saved[1].blob.text()).toContain('Guten Morgen')
})

it('says when the video cannot be made here', async () => {
  broken = true
  await open()
  await userEvent.click(screen.getByRole('button', { name: 'Video with cover (.mp4)' }))
  expect(await screen.findByText('This browser cannot make the video. The audio and the subtitles can be downloaded.')).toBeInTheDocument()
  expect(saved).toHaveLength(0)
})

it('offers no download while the sound is still being saved', () => {
  useRecordings.setState({ items: { r1: { ...recording, capture: 'on' } } })
  render(<Recordings />)
  expect(screen.queryByRole('button', { name: 'Download: Dlf' })).not.toBeInTheDocument()
})
