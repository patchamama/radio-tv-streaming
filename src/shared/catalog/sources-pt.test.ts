// @vitest-environment node
import sources from '../../../public/data/sources.json'
import { EDITIONS } from '../types'

const all = sources as { id: string; kind: string; edition: string; url: string }[]
const of = (edition: string, kind: string) => all.filter((s) => s.edition === edition && s.kind === kind)

it('brings radio, news and podcasts from Portugal and Brazil', () => {
  for (const edition of ['pt-PT', 'pt-BR']) {
    expect(of(edition, 'radio').length).toBeGreaterThanOrEqual(3)
    expect(of(edition, 'news').length).toBeGreaterThanOrEqual(2)
    expect(of(edition, 'podcast').length).toBeGreaterThanOrEqual(1)
  }
})

it('has no source twice and no unknown edition', () => {
  expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
  for (const s of all) expect(EDITIONS as readonly string[]).toContain(s.edition)
})
