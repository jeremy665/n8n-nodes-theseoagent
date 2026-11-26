// Offline smoke test for the built package (run `npm run build` first).
// Loads the compiled action node and credential exactly as n8n would, then
// checks that every operation routes onto one of the 8 public /api/v1
// endpoints, that the icons the node and credential point at exist in dist/,
// and that package.json lists only files that were built.
// No network, no API key needed.

import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'))

let failures = 0
const check = (label, ok, detail = '') => {
  console.log(`  ${ok ? 'PASS' : 'FAIL'} ${label}${!ok && detail ? ` (${detail})` : ''}`)
  if (!ok) failures += 1
}

console.log('smoke: n8n-nodes-theseoagent')

// 1. Every file package.json registers with n8n exists in dist.
for (const rel of [...pkg.n8n.credentials, ...pkg.n8n.nodes]) {
  check(`registered file exists: ${rel}`, existsSync(join(pkgRoot, rel)))
}

// 2. The action node loads and its operations map onto the public API.
const nodePath = join(pkgRoot, 'dist/nodes/TheSeoAgent/TheSeoAgent.node.js')
const { TheSeoAgent } = require(nodePath)
const desc = new TheSeoAgent().description

const EXPECTED = new Set([
  'GET /projects',
  'GET /articles',
  'GET /articles/{id}',
  'POST /agents/generate',
  'POST /agents/publish',
  'POST /agents/keyword-research',
  'POST /agents/audit',
  'GET /jobs/{id}',
])

const seen = new Set()
for (const prop of desc.properties) {
  if (prop.name !== 'operation') continue
  for (const opt of prop.options ?? []) {
    const req = opt.routing?.request
    if (!req) continue
    const url = String(req.url)
      .replace(/^=\{\{\s*"(\/[a-z-]+\/)"\s*\+.*\}\}$/, '$1{id}')
      .trim()
    seen.add(`${req.method} ${url}`)
  }
}
for (const ep of EXPECTED) check(`operation routes to ${ep}`, seen.has(ep))
check(
  'no operation routes outside the 8 endpoints',
  [...seen].every((s) => EXPECTED.has(s)),
  [...seen].filter((s) => !EXPECTED.has(s)).join(', '),
)
check('usableAsTool is on', desc.usableAsTool === true)
check('subtitle is set', typeof desc.subtitle === 'string' && desc.subtitle.length > 0)

// 3. Icons resolve to real files (paths are relative to the compiled file).
const iconFiles = (icon, fromFile) =>
  (typeof icon === 'string' ? [icon] : [icon.light, icon.dark]).map((p) =>
    resolve(dirname(fromFile), p.replace(/^file:/, '')),
  )
for (const f of iconFiles(desc.icon, nodePath))
  check(`node icon exists: ${f.slice(pkgRoot.length + 1)}`, existsSync(f))

const credPath = join(pkgRoot, 'dist/credentials/TheSeoAgentApi.credentials.js')
const { TheSeoAgentApi } = require(credPath)
const cred = new TheSeoAgentApi()
for (const f of iconFiles(cred.icon, credPath))
  check(`credential icon exists: ${f.slice(pkgRoot.length + 1)}`, existsSync(f))
check(
  'credential sends the n8n integration source header',
  cred.authenticate?.properties?.headers?.['X-Integration-Source'] === 'n8n',
)
check('credential test calls GET /projects', cred.test?.request?.url === '/projects')

// 4. Codex metadata ships next to the node.
check(
  'codex .node.json copied into dist',
  existsSync(join(pkgRoot, 'dist/nodes/TheSeoAgent/TheSeoAgent.node.json')),
)

if (failures > 0) {
  console.error(`smoke: ${failures} check(s) failed`)
  process.exit(1)
}
console.log('smoke: all checks passed')
