import type { Entry } from '../../shared/vocabulary/store'
import { toDocx, toMarkdown, toPdf, toXlsx, type Links } from './doc-export'

const e = (id: string, word: string, translation: string, extra: Partial<Entry> = {}) =>
  ({ id, word, translation, lang: 'de', into: 'es', line: `Das ist ${word} | ein "Satz" <b>`, at: 1, updatedAt: 1, source: { title: 'x' }, ...extra }) as unknown as Entry

const entries = [e('a', 'Haus', 'casa', { english: 'house', known: true }), e('b', 'Grüße', 'saludos')]
const links: Links = { viewer: 'https://me.github.io/data/', audio: (x) => (x.id === 'a' ? 'https://me.github.io/data/vocabulary-audio-beep/a.wav' : undefined) }

const read = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(new TextDecoder('latin1').decode(reader.result as ArrayBuffer))
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(blob)
  })

it('writes markdown that opens with the link to the repository and links the sound of each word', () => {
  const md = toMarkdown(entries, links)
  expect(md.split('\n')[2]).toBe('[Vocabulary repository](https://me.github.io/data/)')
  expect(md).toContain('| Haus | casa | house | yes | Das ist Haus \\| ein "Satz" <b> | [audio](https://me.github.io/data/vocabulary-audio-beep/a.wav) |')
  expect(md).toContain('| Grüße | saludos |')
})

it('writes a spreadsheet with the link first, a row for each word and the sound as a link, and no markup from the words', async () => {
  const blob = toXlsx(entries, links)
  expect(blob.type).toContain('spreadsheetml.sheet')
  const text = await read(blob)
  for (const name of ['[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml']) expect(text).toContain(name)
  expect(text).toContain('HYPERLINK("https://me.github.io/data/","Vocabulary repository")')
  expect(text).toContain('HYPERLINK("https://me.github.io/data/vocabulary-audio-beep/a.wav","audio")')
  expect(text).toContain('Das ist Haus | ein &quot;Satz&quot; &lt;b&gt;')
  expect(text).not.toContain('<b>')
})

it('writes a word document with a table, the link to the repository and one for each sound', async () => {
  const blob = toDocx(entries, links)
  expect(blob.type).toContain('wordprocessingml.document')
  const text = await read(blob)
  expect(text).toContain('word/document.xml')
  expect(text.match(/<w:tr>/g)).toHaveLength(3)
  expect(text.match(/<w:hyperlink /g)).toHaveLength(2)
  expect(text).toContain('Target="https://me.github.io/data/" TargetMode="External"')
  expect(text).toContain('Target="https://me.github.io/data/vocabulary-audio-beep/a.wav"')
})

it('writes a PDF that is whole: header, link notes, a table of references that points at its objects, and a page for what does not fit', async () => {
  const many = Array.from({ length: 120 }, (_, i) => e(`w${i}`, `Wort${i}`, `palabra ${i}`))
  const text = await read(toPdf(many, links))
  expect(text.startsWith('%PDF-1.4')).toBe(true)
  expect(text.endsWith('%%EOF')).toBe(true)
  expect(text).toContain('/URI (https://me.github.io/data/)')
  const pages = Number(/\/Count (\d+)/.exec(text)![1])
  expect(pages).toBeGreaterThan(1)
  const start = Number(/startxref\n(\d+)/.exec(text)![1])
  expect(text.slice(start, start + 4)).toBe('xref')
  const first = Number(/xref\n0 \d+\n0{10} 65535 f \n(\d{10})/.exec(text)![1])
  expect(text.slice(first, first + 7)).toBe('1 0 obj')
})

it('writes in a PDF what its fonts have, and a question mark for what they do not', async () => {
  const text = await read(toPdf([e('x', 'Grüße', 'saludos'), e('y', '日本', 'Japón')], links))
  expect(text).toContain('Gr\xfc\xdfe')
  expect(text).toContain('(??')
})
