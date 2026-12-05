import { createHealth, reserveLevel } from './health'

it('colours how much text is ready ahead of the sound', () => {
  expect([9, 5, 4.9, 2, 1.9, -3].map(reserveLevel)).toEqual(['good', 'good', 'low', 'low', 'out', 'out'])
})

const feed = (health: ReturnType<typeof createHealth>, share: number) => {
  for (let i = 0; i < 4; i++) health.wrote(share * 8, 8)
}

it('blames the model when the reserve runs out again and again while writing is slow', () => {
  const health = createHealth()
  feed(health, 0.65)
  expect([health.ranOut(0), health.ranOut(30_000), health.ranOut(60_000)]).toEqual([false, false, true])
  // It starts counting anew.
  expect(health.ranOut(61_000)).toBe(false)
})

it('blames the broadcast when writing is quick, and forgets old scares', () => {
  const quick = createHealth()
  feed(quick, 0.2)
  expect([quick.ranOut(0), quick.ranOut(1000), quick.ranOut(2000)]).toEqual([false, false, false])
  const rare = createHealth()
  feed(rare, 0.65)
  expect([rare.ranOut(0), rare.ranOut(200_000), rare.ranOut(400_000)]).toEqual([false, false, false])
})
