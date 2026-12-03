// @vitest-environment node
import { searchJobs } from './jobs'
import { providers } from './providers'
import type { Account } from '../../shared/secrets'

const account = (id: string, platform: Account['platform']): Account => ({ id, platform, label: id, fields: { key: 'k', secret: 's' } })

it('creates one search per stored account of each platform', () => {
  const jobs = searchJobs([account('a', 'youtube'), account('b', 'youtube'), account('c', 'podcastindex'), account('g', 'github')], 'q')
  expect(jobs.filter((j) => j.provider === 'youtube').map((j) => j.account?.id)).toEqual(['a', 'b'])
  expect(jobs.filter((j) => j.provider === 'podcastindex')).toHaveLength(1)
  expect(jobs.some((j) => j.provider === 'spotify')).toBe(false)
})

it('signs Podcast Index requests without sending the secret', async () => {
  const fetch = vi.fn(async (_u: string, _i?: RequestInit) => Response.json({ feeds: [{ id: 1, title: 'P', url: 'https://x.test/rss' }] }))
  vi.stubGlobal('fetch', fetch)
  const [r] = await providers.podcastindex('p', 'de', account('c', 'podcastindex'))
  const headers = fetch.mock.calls[0][1]!.headers as Record<string, string>
  expect(headers.authorization).toMatch(/^[0-9a-f]{40}$/)
  expect(JSON.stringify(headers)).not.toContain('"s"')
  expect(r.feedUrl).toBe('https://x.test/rss')
})
