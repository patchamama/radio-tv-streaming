import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { VocabularyPage } from './VocabularyPage'
import { crc32 } from './zip'

const saved: [string, Blob][] = []
vi.mock('../../shared/save-file', () => ({ saveFile: (name: string, blob: Blob) => saved.push([name, blob]) }))
vi.mock('../../shared/vocabulary/clips', async (original) => ({
  ...(await original<object>()),
  readClip: async (id: string, type: string) => (id === 'a' ? new Blob(['sound of a'], { type }) : null),
}))

const entry = (id: string, word: string, extra: Partial<Entry> = {}): Entry => ({ id, word, lang: 'de', into: 'es', translation: 'casa', state: 'done', line: `Ja, ${word}`, lineTranslation: 'Sí', source: { title: 'Dlf' }, at: id === 'a' ? 2 : 1, updatedAt: 1, ...extra })

/** Reads a stored zip through its central directory, checking every checksum. */
async function unzip(blob: Blob) {
  const bytes = new Uint8Array(await new Promise<ArrayBuffer>((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.readAsArrayBuffer(blob)
  }))
  const view = new DataView(bytes.buffer)
  const end = bytes.length - 22
  expect(view.getUint32(end, true)).toBe(0x06054b50)
  const files: Record<string, string> = {}
  let at = view.getUint32(end + 16, true)
  for (let i = 0; i < view.getUint16(end + 10, true); i++) {
    const size = view.getUint32(at + 20, true)
    const length = view.getUint16(at + 28, true)
    const local = view.getUint32(at + 42, true)
    const name = new TextDecoder().decode(bytes.slice(at + 46, at + 46 + length))
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    const data = bytes.slice(start, start + size)
    expect(crc32(data)).toBe(view.getUint32(at + 16, true))
    files[name] = new TextDecoder().decode(data)
    at += 46 + length + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
  }
  return files
}

beforeEach(() => {
  saved.length = 0
  usePrefs.setState({ lang: 'en' })
  useVocabulary.setState({ pair: ['de', 'es'], study: 'review', words: {
    a: entry('a', 'Häuser/..', { clip: { type: 'audio/mpeg', text: 'Ja, Häuser', words: [{ text: 'Ja,', start: 0, end: 0.5 }, { text: 'Häuser', start: 0.5, end: 1.2 }] } }),
    b: entry('b', 'Hund', { clip: { type: 'audio/mpeg', text: 'Ja, Hund' } }),
  } })
})

it('checks sums as every zip reader does', () => {
  expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
})

it('downloads one package with the words, their sound, subtitles and the names that join them', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'ZIP' }))
  await vi.waitFor(() => expect(saved).toHaveLength(1))
  expect(saved[0][0]).toBe('vocabulary.zip')
  const files = await unzip(saved[0][1])
  expect(Object.keys(files).sort()).toEqual(['audio/001-Häuser.mp3', 'subtitles/001-Häuser.srt', 'subtitles/002-Hund.srt', 'vocabulary.csv', 'vocabulary.json'])
  expect(files['audio/001-Häuser.mp3']).toBe('sound of a')
  const [first, second] = JSON.parse(files['vocabulary.json']) as (Entry & { files: Record<string, string> })[]
  expect(first.files).toEqual({ audio: 'audio/001-Häuser.mp3', subtitles: 'subtitles/001-Häuser.srt' })
  expect(second.files).toEqual({ subtitles: 'subtitles/002-Hund.srt' })
  expect(files['subtitles/001-Häuser.srt']).toContain('00:00:00,500 --> 00:00:01,200')
  expect(files['subtitles/001-Häuser.srt']).toContain('<b>Häuser</b>')
  expect(files['vocabulary.csv']).toContain('Hund')
  expect(screen.getByRole('status')).toHaveTextContent('1 words go without their sound')
})
