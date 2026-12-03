// @vitest-environment node
import 'fake-indexeddb/auto'
import { cacheClear, cachePut, cacheSearch } from './db'

it('stores contents and finds them offline, ignoring accents', async () => {
  await cachePut([{ id: '1', title: 'Köln Nachrichten', date: '2025-01-01' }, { id: '2', title: 'Other' }])
  await cachePut([{ id: '1', title: 'Köln Nachrichten neu', date: '2025-01-02' }])
  expect((await cacheSearch('koln')).map((r) => r.title)).toEqual(['Köln Nachrichten neu'])
  await cacheClear()
  expect(await cacheSearch('koln')).toEqual([])
})
