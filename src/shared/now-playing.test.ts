// @vitest-environment node
import { currentOf, fetchSlots } from './now-playing'
import { formatWhen } from './format'

const at = (iso: string) => new Date(iso).getTime()

it('finds the programme on air in the ARD guide', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ channels: [{ id: 'phoenix', timeSlots: [[
    { coreTitle: 'Before', broadcastedOn: '2026-12-04T09:00:00+01:00', broadcastEnd: '2026-12-04T10:00:00+01:00' },
    { coreTitle: 'Now', broadcastedOn: '2026-12-04T10:00:00+01:00', broadcastEnd: '2026-12-04T11:00:00+01:00' },
  ]] }] })))
  const slots = await fetchSlots({ type: 'ard', key: 'phoenix' })
  expect(currentOf(slots, at('2026-12-04T10:30:00+01:00'))).toMatchObject({ title: 'Now' })
  expect(currentOf(slots, at('2026-12-04T12:30:00+01:00'))).toBeNull()
})

it('reads the ORF schedule and the WDR radio text', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => url.includes('orf.at')
    ? Response.json([{ broadcasts: [{ title: 'Journal', start: 1000, end: 2000 }] }])
    : new Response('ARD Infonacht\n')))
  expect(currentOf(await fetchSlots({ type: 'orf', key: 'oe1' }), 1500)?.title).toBe('Journal')
  expect(currentOf(await fetchSlots({ type: 'wdr', key: 'wdr5' }), 5)?.title).toBe('ARD Infonacht')
})

it('never builds an address from an unexpected key', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  await expect(fetchSlots({ type: 'wdr', key: '../x?y' })).rejects.toThrow()
  expect(fetch).not.toHaveBeenCalled()
})

it('shows only the time for entries of the same day', () => {
  const now = new Date(2026, 11, 4, 18, 0)
  expect(formatWhen(new Date(2026, 11, 4, 9, 5).toISOString(), 'de', now)).toBe('09:05')
  expect(formatWhen(new Date(2026, 11, 3, 9, 5).toISOString(), 'de', now)).toMatch(/3\..*2026.*09:05/)
  expect(formatWhen('garbage', 'de', now)).toBe('')
})
