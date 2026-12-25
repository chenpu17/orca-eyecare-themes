import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parsePluginManifest } from '../../orca/src/shared/plugins/manifest/plugin-manifest.ts'
import { hashPluginTree } from '../../orca/src/main/plugins/artifacts/plugin-content-hash.ts'
import { EYECARE_THEMES } from '../src/themes-catalog.ts'

const parsed = parsePluginManifest(JSON.parse(readFileSync('archive/orca-plugin.json', 'utf8')))
assert.ok(parsed.ok, parsed.error)
const { version, contributes } = parsed.manifest
if (process.env.GITHUB_REF_TYPE === 'tag') assert.equal(process.env.GITHUB_REF_NAME, `v${version}`)

for (const [key, file] of [['themes', 'appPath'], ['terminalThemes', 'terminalPath']]) {
  assert.deepEqual(
    contributes[key].map(({ id, path }) => [id, path]).sort(),
    EYECARE_THEMES.map((item) => [item.id, item[file]]).sort()
  )
}

const checkout = await hashPluginTree('plugin')
const archive = await hashPluginTree('archive')
assert.ok(checkout.ok, checkout.error)
assert.ok(archive.ok, archive.error)
assert.deepEqual(archive, checkout)
console.log(`EyeCare v${version} · ${archive.fileCount} files · Orca contentHash ${archive.hash}`)
