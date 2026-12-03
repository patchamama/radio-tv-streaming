// @vitest-environment node
import { decrypt, encrypt } from './crypto'

it('round-trips data and never stores it in clear text', async () => {
  const sealed = await encrypt({ token: 'secret-token' }, 'master')
  expect(JSON.stringify(sealed)).not.toContain('secret-token')
  await expect(decrypt(sealed, 'master')).resolves.toEqual({ token: 'secret-token' })
})
it('rejects a wrong master password', async () => {
  await expect(decrypt(await encrypt({ a: 1 }, 'master'), 'other')).rejects.toThrow()
})
it('uses a fresh salt and iv every time', async () => {
  const [a, b] = [await encrypt(1, 'p'), await encrypt(1, 'p')]
  expect(a.salt).not.toBe(b.salt)
  expect(a.iv).not.toBe(b.iv)
})
