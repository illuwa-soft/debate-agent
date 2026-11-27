import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const { scripts } = JSON.parse(readFileSync(new URL('package.json', root)))
const readme = readFileSync(new URL('README.md', root), 'utf8')

// pnpm 내장 명령은 같은 이름의 스크립트보다 먼저 실행됩니다.
// 예: `pnpm deploy`는 deploy 스크립트가 아니라 워크스페이스 배포 명령입니다.
const PNPM_BUILTINS = [
  'add',
  'audit',
  'deploy',
  'exec',
  'dlx',
  'install',
  'link',
  'list',
  'outdated',
  'pack',
  'publish',
  'remove',
  'run',
  'update',
  'why',
]

const readmeCommands = [...readme.matchAll(/\bpnpm (run )?([\w:-]+)/g)].map(
  ([, run, name]) => ({ run: Boolean(run), name }),
)

test('no package script shares its name with a pnpm built-in command', () => {
  const clashes = Object.keys(scripts).filter((name) =>
    PNPM_BUILTINS.includes(name),
  )
  assert.deepEqual(clashes, [])
})

test('every README pnpm command names an existing script or built-in', () => {
  const unknown = readmeCommands
    .filter(({ run, name }) => run || !PNPM_BUILTINS.includes(name))
    .filter(({ name }) => !(name in scripts))
    .map(({ run, name }) => `pnpm ${run ? 'run ' : ''}${name}`)
  assert.deepEqual(unknown, [])
})

test('deploy:code deploys without uploading secrets', () => {
  assert.match(scripts['deploy:code'], /wrangler deploy/)
  assert.doesNotMatch(scripts['deploy:code'], /secrets-file|secret bulk/)
})
