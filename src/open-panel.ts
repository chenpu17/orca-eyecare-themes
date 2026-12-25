import { fileURLToPath } from 'node:url'
import { parseOrcaEnvelope, runOrcaCli } from './cli.ts'

export const PLUGIN_ID = 'eyecare-themes'
export const PANEL_ID = 'gallery'

function pluginKeyFromWorkerFile(filePath: string): string | null {
  const parts = filePath.split(/[\\/]+/)
  for (let i = parts.length - 2; i >= 1; i -= 1) {
    const segment = parts[i]!
    const next = parts[i + 1] ?? ''
    if (
      parts[i - 1] === 'plugins' &&
      segment.endsWith(`.${PLUGIN_ID}`) &&
      /^([0-9a-f]{16,}|current)$/i.test(next)
    ) {
      return segment
    }
  }
  return null
}

type PluginListItem = {
  pluginKey?: string
  status?: string
  isDev?: boolean
}

export async function openGalleryPanel(beforeOpen: () => void): Promise<void> {
  let workerFile: string | null = null
  try {
    workerFile = fileURLToPath(import.meta.url)
  } catch {
    workerFile = null
  }
  const pathKey = workerFile ? pluginKeyFromWorkerFile(workerFile) : null

  const listRes = await runOrcaCli(['plugin', 'list', '--json'], { timeoutMs: 8_000 })
  const listEnv = parseOrcaEnvelope<{ plugins?: PluginListItem[] }>(listRes.stdout, listRes.stderr)
  const plugins = listEnv.ok && Array.isArray(listEnv.result?.plugins) ? listEnv.result.plugins : []

  const candidates = plugins.filter(
    (p) =>
      typeof p.pluginKey === 'string' &&
      p.pluginKey.endsWith(`.${PLUGIN_ID}`) &&
      (p.status === 'running' || p.status === 'idle')
  )

  let key: string | null = null
  if (pathKey && candidates.some((c) => c.pluginKey === pathKey)) {
    key = pathKey
  } else if (candidates.length === 1) {
    key = candidates[0]!.pluginKey ?? null
  } else if (!pathKey) {
    const dev =
      candidates.find((c) => c.isDev === true) ??
      candidates.find((c) => c.pluginKey === `local.${PLUGIN_ID}`)
    key = dev?.pluginKey ?? candidates[0]?.pluginKey ?? `local.${PLUGIN_ID}`
  } else {
    key = candidates[0]?.pluginKey ?? pathKey
  }

  if (!key) {
    throw new Error('Could not resolve plugin key for EyeCare Themes')
  }

  beforeOpen()
  const openRes = await runOrcaCli(['plugin', 'open', key, '--panel', PANEL_ID, '--json'], {
    timeoutMs: 8_000
  })
  const openEnv = parseOrcaEnvelope<{ kind: string; pluginKey: string; panelId: string }>(
    openRes.stdout, openRes.stderr
  )
  if (!openEnv.ok) {
    throw new Error(`Failed to open EyeCare gallery panel: ${openEnv.message}`)
  }
  const result = openEnv.result
  if (openRes.code !== 0 || result?.kind !== 'panel' || result.pluginKey !== key || result.panelId !== PANEL_ID) {
    throw new Error('Orca did not confirm the requested EyeCare gallery')
  }
}
