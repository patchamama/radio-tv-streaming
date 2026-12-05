// @vitest-environment node
import { route } from './translate-route'

const names = (from: string, to: string) => route(from, to).map((step) => `${step.repo.split('opus-mt-')[1]}${step.prefix ?? ''}`)

it.each([
  ['de', 'es', ['de-es']],
  ['en', 'de', ['en-de']],
  ['pt', 'en', ['ROMANCE-en']],
  ['pt', 'de', ['ROMANCE-en', 'en-de']],
  ['de', 'pt', ['de-en', 'en-ROMANCE>>pt<< ']],
  ['es', 'es', []],
  ['ja', 'es', []],
])('translates from %s to %s through %j', (from, to, steps) => {
  expect(names(from, to)).toEqual(steps)
})
