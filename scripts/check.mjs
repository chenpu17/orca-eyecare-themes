import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { runOrcaCli } from '../src/cli.ts'

process.env.ORCA_BACKGROUND_LAUNCH = '1'
const release = !process.argv.includes('--dev')
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const manifest = JSON.parse(readFileSync('orca-plugin.json', 'utf8'))
const head = release ? git('rev-parse', 'HEAD') : null

function checkReleaseTree() {
  if (git('status', '--porcelain', '--untracked-files=all', '--', '.')) {
    throw new Error('Release checks require a clean working tree. Use pnpm check:dev for local edits.')
  }
  if (git('rev-parse', 'HEAD') !== head) throw new Error('HEAD changed during release checks.')
  const tags = git('tag', '--points-at', 'HEAD', '--list', 'v[0-9]*').split('\n').filter(Boolean)
  if (tags.some((tag) => tag !== 'v' + manifest.version)) {
    throw new Error('Release tag does not match orca-plugin.json.')
  }
}

if (release) checkReleaseTree()
const commands = ['validate', 'test', 'check']
if (release) commands.push('release-entry')
for (const command of commands) {
  const result = await runOrcaCli(['plugin', command, '.', '--json'], { timeoutMs: 120_000 })
  if (result.stderr) process.stderr.write(result.stderr)
  const output = result.stdout && JSON.parse(result.stdout)
  if (result.code !== 0 || !output?.ok || output.result?.valid === false) {
    process.stderr.write(result.stdout)
    throw new Error(`orca plugin ${command} failed`)
  }
  if (command === 'release-entry') {
    checkReleaseTree()
    const { entry, note } = output.result ?? {}
    if (note || !entry?.contentHash || entry.commit !== head || entry.version !== manifest.version) {
      throw new Error(note || 'Missing or mismatched release entry for HEAD.')
    }
    process.stdout.write(result.stdout)
  }
  console.log(`orca plugin ${command} passed`)
}
