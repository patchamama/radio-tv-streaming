import { parseFeed } from './parse'
import { readText } from './read'

const latin = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0))

it('reads a feed in the alphabet it declares', async () => {
  const xml = '<?xml version="1.0" encoding="ISO-8859-1"?><rss><channel><item><title>Schöne Grüße</title></item></channel></rss>'
  expect(await readText(new Response(latin(xml)))).toContain('Schöne Grüße')
})

it('takes the alphabet from the answer of the server when it names one', async () => {
  expect(await readText(new Response(latin('Möwe'), { headers: { 'content-type': 'text/xml; charset=windows-1252' } }))).toBe('Möwe')
})

it('reads everything else as UTF-8, also with a name it does not know', async () => {
  expect(await readText(new Response('Möwe ñ'))).toBe('Möwe ñ')
  expect(await readText(new Response('Möwe', { headers: { 'content-type': 'text/xml; charset=klingon' } }))).toBe('Möwe')
})

it('writes out the named letters of web pages', () => {
  const xml = '<rss><channel><item><title>&amp;Ouml;ffentlich: Gr&amp;uuml;&amp;szlig;e &amp;bdquo;ja&amp;ldquo; &amp;ndash; Espa&amp;ntilde;a &amp;eacute;</title></item></channel></rss>'
  expect(parseFeed(xml, 's')[0].title).toBe('Öffentlich: Grüße „ja“ – España é')
})
