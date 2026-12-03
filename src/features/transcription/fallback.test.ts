import { withFallback } from './fallback'

it('uses the second way of reading the audio when the first one fails', async () => {
  const calls: string[] = []
  await withFallback(
    [async () => { calls.push('direct'); throw new Error('cannot decode') }, async () => { calls.push('player') }],
    () => false,
    () => calls.push('switch'),
  )
  expect(calls).toEqual(['direct', 'switch', 'player'])
})

it('stops on cancel and reports the last failure', async () => {
  const second = vi.fn()
  await expect(withFallback([async () => { throw new Error('a') }, second], () => true, vi.fn())).rejects.toThrow('a')
  expect(second).not.toHaveBeenCalled()
  await expect(withFallback([async () => { throw new Error('a') }, async () => { throw new Error('b') }], () => false, vi.fn())).rejects.toThrow('b')
})
