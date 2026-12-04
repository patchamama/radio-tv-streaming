// @vitest-environment node
import { parseFeed } from './parse'

const rss = `<rss><channel>
<item><title>Alt &amp; gut</title><link>https://x.test/a</link><pubDate>Mon, 01 Dec 2025 10:00:00 GMT</pubDate>
<description><![CDATA[<p>Hallo <b>Welt</b>&nbsp;&#8211; ok</p>]]></description></item>
<item><title>Neu</title><link>javascript:alert(1)</link><pubDate>Tue, 02 Dec 2025 10:00:00 GMT</pubDate>
<enclosure url="https://x.test/e.mp3" type="audio/mpeg"/><itunes:duration>01:40</itunes:duration></item>
</channel></rss>`

const youtube = `<feed><entry><yt:videoId>abc123</yt:videoId><title>Video</title>
<link rel="alternate" href="https://www.youtube.com/watch?v=abc123"/><published>2025-12-01T00:00:00+00:00</published>
<media:group><media:description>Desc</media:description><media:community><media:statistics views="1063"/></media:community></media:group>
</entry></feed>`

const rdf = `<rdf:RDF><item><title>R</title><link>https://x.test/r</link><dc:date>2025-11-30T08:00:00Z</dc:date></item></rdf:RDF>`

describe('parseFeed', () => {
  it('parses RSS newest first, as plain text, with audio and duration', () => {
    const [neu, alt] = parseFeed(rss, 's')
    expect(neu).toMatchObject({ title: 'Neu', audioUrl: 'https://x.test/e.mp3', duration: '01:40', sourceId: 's' })
    expect(alt).toMatchObject({ title: 'Alt & gut', summary: 'Hallo Welt – ok', date: '2025-12-01T10:00:00.000Z' })
  })
  it('drops unsafe links', () => {
    expect(parseFeed(rss, 's')[0].link).toBe('')
  })
  it('parses YouTube feeds with view counts', () => {
    expect(parseFeed(youtube, 'y')[0]).toMatchObject({ videoId: 'abc123', views: 1063, summary: 'Desc', link: 'https://www.youtube.com/watch?v=abc123' })
  })
  it('parses RDF feeds', () => {
    expect(parseFeed(rdf, 'r')[0]).toMatchObject({ title: 'R', date: '2025-11-30T08:00:00.000Z' })
  })
  it('returns no items for unrelated documents', () => {
    expect(parseFeed('<html></html>', 'z')).toEqual([])
  })
  it('keeps a secure thumbnail when the feed offers one', () => {
    const xml = `<rss><channel><item><title>a</title><itunes:image href="https://x.test/i.jpg"/></item>
<item><title>b</title><description><![CDATA[<img src="https://x.test/d.png"> t]]></description></item>
<item><title>c</title><media:thumbnail url="http://x.test/insecure.jpg"/></item></channel></rss>`
    expect(parseFeed(xml, 's').map((i) => i.image)).toEqual(['https://x.test/i.jpg', 'https://x.test/d.png', undefined])
  })
})

it('takes the index of a video from its whole description', () => {
  const long = 'x'.repeat(600)
  const xml = `<feed xmlns:yt="y" xmlns:media="m"><entry><yt:videoId>abcdefghijk</yt:videoId><title>T</title><media:group><media:description>${long}\n0:00 Start\n5:30 Mitte &amp; Ende</media:description></media:group></entry></feed>`
  expect(parseFeed(xml, 's')[0].chapters).toEqual([{ time: 0, title: 'Start' }, { time: 330, title: 'Mitte & Ende' }])
})
