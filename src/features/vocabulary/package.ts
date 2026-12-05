import { highlightSrt } from '../../shared/subtitles'
import { extensionOf, readClip } from '../../shared/vocabulary/clips'
import type { Entry } from '../../shared/vocabulary/store'
import { toCsv } from './export'
import { zip, type ZipFile } from './zip'

const text = (name: string, content: string): ZipFile => ({ name, data: new TextEncoder().encode(content) })

const bytes = (blob: Blob) =>
  new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer))
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(blob)
  })

/** A word as part of a file name that every system accepts. */
const safe = (word: string) => word.replace(/[^\p{L}\p{N} -]/gu, '').trim().slice(0, 40) || 'word'

/** Everything about the words in one file. Answers also how many had sound that is not in this browser. */
export async function packWords(entries: Entry[]) {
  const files: ZipFile[] = []
  const listed = []
  let silent = 0
  for (const [i, e] of entries.entries()) {
    const name = `${String(i + 1).padStart(3, '0')}-${safe(e.word)}`
    const joined: { audio?: string; subtitles?: string } = {}
    if (e.clip) {
      const sound = await readClip(e.id, e.clip.type).catch(() => null)
      if (sound) {
        joined.audio = `audio/${name}.${extensionOf(e.clip.type)}`
        files.push({ name: joined.audio, data: await bytes(sound) })
      } else silent++
      joined.subtitles = `subtitles/${name}.srt`
      const line = { start: 0, end: e.clip.words?.at(-1)?.end ?? 0, text: e.clip.text, words: e.clip.words, translation: e.lineTranslation }
      files.push(text(joined.subtitles, `\uFEFF${highlightSrt([line])}`))
    }
    listed.push({ ...e, files: joined })
  }
  files.unshift(text('vocabulary.json', JSON.stringify(listed, null, 1)), text('vocabulary.csv', `\uFEFF${toCsv(entries)}`))
  return { blob: zip(files), silent }
}
