// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSiteServer } from './server.cjs'

const root = mkdtempSync(join(tmpdir(), 'site-'))
const site = join(root, 'site')
mkdirSync(join(site, 'data'), { recursive: true })
writeFileSync(join(site, 'index.html'), '<h1>home</h1>')
writeFileSync(join(site, 'data', 'sources.json'), '"bundled"')
writeFileSync(join(root, 'secret.txt'), 'secret')

let online = true
const asked: string[] = []
const server = createSiteServer({
  root: site,
  live: 'https://live.test/app/',
  fetchImpl: async (url: string) => {
    asked.push(url)
    if (!online) throw new Error('offline')
    return new Response('"fresh"')
  },
})
let port = 0

beforeAll(() => new Promise<void>((done) => server.listen(0, '127.0.0.1', () => ((port = (server.address() as AddressInfo).port), done()))))
afterAll(() => {
  server.close()
  rmSync(root, { recursive: true, force: true })
})

// node:http sends the path untouched, so traversal attempts really reach the server.
const get = (path: string) =>
  new Promise<{ status: number; type: string; body: string }>((done, fail) => {
    request({ host: '127.0.0.1', port, path }, (res) => {
      let body = ''
      res.on('data', (chunk) => (body += chunk))
      res.on('end', () => done({ status: res.statusCode!, type: String(res.headers['content-type']), body }))
    }).on('error', fail).end()
  })

it('serves the bundled site', async () => {
  expect(await get('/')).toEqual({ status: 200, type: 'text/html; charset=utf-8', body: '<h1>home</h1>' })
})

it('takes catalog and feeds from the published site, and the bundled copy without internet', async () => {
  online = true
  expect((await get('/data/sources.json?x=1')).body).toBe('"fresh"')
  expect(asked.at(-1)).toBe('https://live.test/app/data/sources.json')
  online = false
  expect((await get('/data/sources.json')).body).toBe('"bundled"')
})

it.each(['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/data/..%2f..%2fsecret.txt', '/%', '/missing.js'])('does not serve %s', async (path) => {
  online = false
  const res = await get(path)
  expect(res.status).toBe(404)
  expect(res.body).not.toContain('secret')
})
