import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const tag = process.env.GITHUB_REF_NAME ?? execSync('git describe --tags --abbrev=0').toString().trim()
if (tag !== `v${version}`) {
  console.error(`Tag ${tag} does not match package.json version ${version}`)
  process.exit(1)
}
console.log(`Version ${version} matches tag ${tag}`)
