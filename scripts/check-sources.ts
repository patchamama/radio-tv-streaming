import { readFileSync } from 'node:fs'
import type { Source } from '../src/shared/types'

const sources: Source[] = JSON.parse(readFileSync('public/data/sources.json', 'utf8'))
const broken: string[] = []
await Promise.all(
  sources.filter((s) => !s.external).map(async (s) => {
    const abort = new AbortController()
    const timer = setTimeout(() => abort.abort(), 20_000)
    try {
      const res = await fetch(s.url, { signal: abort.signal })
      if (!res.ok) broken.push(`${s.id}: HTTP ${res.status}`)
    } catch (error) {
      broken.push(`${s.id}: ${error instanceof Error ? error.message : error}`)
    } finally {
      clearTimeout(timer)
      abort.abort()
    }
  }),
)
console.log(broken.length ? broken.join('\n') : 'All sources reachable')
process.exit(broken.length ? 1 : 0)
