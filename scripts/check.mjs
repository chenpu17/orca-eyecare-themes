import { runOrcaCli } from '../src/cli.ts'

process.env.ORCA_BACKGROUND_LAUNCH = '1'
for (const command of ['validate', 'test', 'check', 'release-entry']) {
  const result = await runOrcaCli(['plugin', command, '.', '--json'], { timeoutMs: 120_000 })
  if (result.stderr) process.stderr.write(result.stderr)
  const output = result.stdout && JSON.parse(result.stdout)
  if (result.code !== 0 || !output?.ok || output.result?.valid === false) {
    process.stderr.write(result.stdout)
    throw new Error(`orca plugin ${command} failed`)
  }
  console.log(`orca plugin ${command} passed`)
  if (command === 'release-entry') process.stdout.write(result.stdout)
}
