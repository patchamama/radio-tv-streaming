const { createServer } = require('node:http')
const { readFile } = require('node:fs/promises')
const { extname, join, resolve, sep } = require('node:path')

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
}

/** Serves the bundled site on this machine only. Catalog and feeds come from the published site when reachable. */
function createSiteServer({ root, live, fetchImpl = fetch }) {
  const base = resolve(root)
  return createServer(async (req, res) => {
    const missing = () => res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found')
    let path
    try {
      path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    } catch {
      return missing()
    }
    const file = join(base, path.endsWith('/') ? `${path}index.html` : path)
    if (!file.startsWith(base + sep)) return missing()
    const headers = { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }
    if (live && path.startsWith('/data/')) {
      try {
        const relative = file.slice(base.length + 1).split(sep).map(encodeURIComponent).join('/')
        const response = await fetchImpl(live + relative, { signal: AbortSignal.timeout(5000) })
        if (response.ok) return res.writeHead(200, headers).end(Buffer.from(await response.arrayBuffer()))
      } catch {
        // No connection: the copy shipped with the app is used.
      }
    }
    try {
      const body = await readFile(file)
      res.writeHead(200, headers).end(body)
    } catch {
      missing()
    }
  })
}

module.exports = { createSiteServer }
