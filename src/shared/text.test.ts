// @vitest-environment node
import { parseFeed } from './feeds/parse'
import { readText } from './feeds/read'
import { fetchSlots } from './now-playing'
import { cleanText } from './text'

const latin = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0))
const utf8 = (s: string) => new TextEncoder().encode(s)
const read = (bytes: Uint8Array<ArrayBuffer>, type?: string) => readText(new Response(bytes, type ? { headers: { 'content-type': type } } : undefined))

afterEach(() => vi.unstubAllGlobals())

it.each([
  ['named by the server', latin('Köln'), 'text/plain; charset=iso-8859-1'],
  ['not named at all', latin('Köln'), undefined],
  ['wrongly named UTF-8', latin('Köln'), 'text/plain; charset=utf-8'],
  ['plain UTF-8', utf8('Köln'), undefined],
  ['UTF-8 although the server says otherwise, with its mark', Uint8Array.from([0xef, 0xbb, 0xbf, ...utf8('Köln')]), 'text/plain; charset=iso-8859-1'],
  ['UTF-16 with its mark', Uint8Array.from([0xff, 0xfe, 0x4b, 0, 0xf6, 0, 0x6c, 0, 0x6e, 0]), undefined],
])('reads text %s', async (_, bytes, type) => {
  expect(await read(bytes, type)).toBe('Köln')
})

it('keeps UTF-8 that has one broken byte in it as UTF-8', async () => {
  expect(await read(Uint8Array.from([...utf8('Köln und Zürich '), 0xff]))).toBe('Köln und Zürich �')
})

it('gives the quotes and dashes of Windows their place', async () => {
  expect(await read(Uint8Array.from([0x93, 0x4a, 0x61, 0x94, 0x20, 0x96]))).toBe('“Ja” –')
})

it.each([
  ['KÃ¶ln â€“ ZÃ¼rich', 'Köln – Zürich'],
  ['SÃ£o Paulo', 'São Paulo'],
  ['Julia &amp; Katja &#150; &ouml;', 'Julia & Katja – ö'],
  ['“MAÇÔ e “MAÇÃ”', '“MAÇÔ e “MAÇÃ”'],
  ['Âge, Ärger, Señor', 'Âge, Ärger, Señor'],
  ['Café', 'Café'],
])('puts %j right as %j', (from, to) => {
  expect(cleanText(from)).toBe(to)
})

it('applies the same to feeds and to every on air title', async () => {
  expect(parseFeed('<rss><channel><item><title>KÃ¶ln</title></item></channel></rss>', 'x')[0].title).toBe('Köln')
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify([{ broadcasts: [{ title: 'Ã–1 Klassik &amp; mehr', start: 0, end: 1 }] }])))
  expect((await fetchSlots({ type: 'orf', key: 'oe1' }))[0].title).toBe('Ö1 Klassik & mehr')
})
