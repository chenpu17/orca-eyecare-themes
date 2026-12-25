import { readFileSync } from 'node:fs'
import type { Disposable, OrcaWorkerApi } from 'orca/worker'
import { openGalleryPanel } from './open-panel.ts'
import type { EyeCareStateSnapshot, PanelAppearance } from './protocol.ts'
import {
  EYECARE_THEMES,
  findThemeById,
  pickNextTheme,
  type CycleScope,
  type EyeCareThemeMeta,
  type StatusBarLanguage
} from './themes-catalog.ts'

const STORAGE_KEY_SELECTION = 'selection'
const STORAGE_KEY_ENABLED = 'switchingEnabled'

const DEFAULT_LIGHT_ID = 'matcha-paper'
const DEFAULT_DARK_ID = 'forest-dusk'
const MIN_ORCA_VERSION = '1.4.284'

type ArtifactPair = { app: string; terminal: string }
type ApplyOutcome =
  | { ok: true; theme: EyeCareThemeMeta; snapshot: EyeCareStateSnapshot }
  | { ok: false; error: string; snapshot: EyeCareStateSnapshot }

const artifactCache = new Map<string, ArtifactPair>()
let disposables: Disposable[] = []

function loadThemeArtifacts(theme: EyeCareThemeMeta): ArtifactPair {
  const cached = artifactCache.get(theme.id)
  if (cached) return cached

  const appRaw = readFileSync(new URL(`../${theme.appPath}`, import.meta.url), 'utf8')
  const terminalRaw = readFileSync(new URL(`../${theme.terminalPath}`, import.meta.url), 'utf8')

  const appParsed = JSON.parse(appRaw) as Record<string, unknown>
  if ('background' in appParsed) {
    delete appParsed.background
  }

  const pair: ArtifactPair = {
    app: JSON.stringify(appParsed),
    terminal: terminalRaw.trim()
  }
  artifactCache.set(theme.id, pair)
  return pair
}

function isChineseLocale(): boolean {
  const lang = process.env.LC_ALL || process.env.LC_MESSAGES || process.env.LANG || ''
  if (/^zh(?:\b|_)/i.test(lang)) return true
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().locale
    return /^zh\b/i.test(resolved)
  } catch {
    return false
  }
}

function normalizeCycleScope(value: unknown): CycleScope {
  return value === 'light' || value === 'dark' || value === 'all' ? value : 'all'
}

function normalizeStatusBarLanguage(value: unknown): StatusBarLanguage {
  return value === 'zh' || value === 'en' || value === 'auto' ? value : 'auto'
}

function errorCodeOf(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code
    return typeof code === 'string' ? code : undefined
  }
  return undefined
}

function errorMessageOf(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

export default async function activate(orca: OrcaWorkerApi): Promise<void> {
  disposables = []

  let activeThemeId: string | null = null
  let observedRevision: string | null = null
  let observedMode: PanelAppearance['mode'] | null = null
  let previousThemeId: string | null = null
  let lastLightId = DEFAULT_LIGHT_ID
  let lastDarkId = DEFAULT_DARK_ID
  let cycleScope: CycleScope = 'all'
  let statusBarLanguage: StatusBarLanguage = 'auto'
  let switchingEnabled = false
  let lastError: string | null = null
  let queueTail: Promise<unknown> = Promise.resolve()
  let openInFlight = false

  const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
    const next = queueTail.then(task, task)
    queueTail = next.then(
      () => undefined,
      () => undefined
    )
    return next
  }

  const canApplyAppearance = (): boolean =>
    orca.host.has('appearance.read') && orca.host.has('appearance.apply')

  const preferZh = (): boolean =>
    statusBarLanguage === 'zh' || (statusBarLanguage === 'auto' && isChineseLocale())

  const themeLabel = (theme: EyeCareThemeMeta): string => (preferZh() ? theme.shortZh : theme.shortEn)

  const themeFullName = (theme: EyeCareThemeMeta): string =>
    preferZh() ? `${theme.nameZh} (${theme.nameEn})` : `${theme.nameEn} (${theme.nameZh})`

  const buildSnapshot = (): EyeCareStateSnapshot => ({
    themes: EYECARE_THEMES,
    activeThemeId,
    lastLightId,
    lastDarkId,
    cycleScope,
    statusBarLanguage,
    canApplyAppearance: canApplyAppearance(),
    switchingEnabled,
    lastError
  })

  const broadcastState = (): void => {
    try {
      orca.panels.post('eyecare.state', buildSnapshot())
    } catch {
      // No open panel or host dropped fire-and-forget post.
    }
  }

  const syncStatusBar = async (): Promise<void> => {
    if (!orca.host.has('statusBar.update')) return

    const current = findThemeById(activeThemeId)
    const previous = findThemeById(previousThemeId)
    const next = pickNextTheme(activeThemeId ?? previousThemeId, cycleScope)
    const zh = preferZh()

    const cycleText = current
      ? themeLabel(current)
      : previous
        ? (zh ? '上次·' : 'Last · ') + themeLabel(previous)
        : zh ? '护眼切换' : 'EyeCare'
    const cycleTooltip = switchingEnabled
      ? (zh ? `点击切换到「${next.nameZh}」` : `Click to apply ${next.nameEn}`)
      : (zh ? '查看外观变更说明并启用切换' : 'Review appearance changes and enable switching')

    const galleryText = zh ? '护眼主题' : 'EyeCare'
    const galleryTooltip = zh
      ? 'EyeCare：点击打开侧边栏护眼主题画廊'
      : 'EyeCare: Click to open the Theme Gallery sidebar'

    try {
      await Promise.all([
        orca.host.call('statusBar.update', {
          id: 'cycle-theme',
          icon: 'refresh',
          text: cycleText,
          tooltip: cycleTooltip
        }),
        orca.host.call('statusBar.update', {
          id: 'open-gallery',
          icon: 'layers',
          text: galleryText,
          tooltip: galleryTooltip
        })
      ])
    } catch (error) {
      orca.log(`statusBar.update failed: ${errorMessageOf(error)}`)
    }
  }

  const readSettings = async (): Promise<void> => {
    try {
      const [scopeVal, langVal] = await Promise.all([
        orca.settings.get('cycleScope'),
        orca.settings.get('statusBarLanguage')
      ])
      cycleScope = normalizeCycleScope(scopeVal)
      statusBarLanguage = normalizeStatusBarLanguage(langVal)
    } catch {
      // Keep defaults when settings are unavailable.
    }
  }

  const readStorage = async (): Promise<void> => {
    try {
      const [selection, enabled] = await Promise.all([
        orca.storage.get(STORAGE_KEY_SELECTION),
        orca.storage.get(STORAGE_KEY_ENABLED)
      ])
      switchingEnabled = enabled === true
      const saved = selection && typeof selection === 'object' && !Array.isArray(selection)
        ? selection
        : {
            id: await orca.storage.get('activeThemeId'),
            revision: await orca.storage.get('lastAppliedRevision'),
            light: await orca.storage.get('lastLightId'),
            dark: await orca.storage.get('lastDarkId')
          }
      if (typeof saved.light === 'string' && findThemeById(saved.light)?.mode === 'light') {
        lastLightId = saved.light
      }
      if (typeof saved.dark === 'string' && findThemeById(saved.dark)?.mode === 'dark') {
        lastDarkId = saved.dark
      }
      if (typeof saved.id !== 'string' || !findThemeById(saved.id) || typeof saved.revision !== 'string' || !saved.revision) return

      // Revisions are random per Orca session. History can guide a toggle but cannot prove selection.
      previousThemeId = saved.id
      if (orca.host.has('appearance.read')) {
        const { revision } = await orca.host.call('appearance.read', {})
        observedRevision = revision
        if (saved.revision === revision) {
          activeThemeId = previousThemeId
          previousThemeId = null
        }
      }
    } catch (error) {
      orca.log(`Could not restore EyeCare history: ${errorMessageOf(error)}`)
    }
  }

  const reconcileExternalAppearance = async (panel?: PanelAppearance): Promise<boolean> => {
    if ((!observedRevision && !panel) || !orca.host.has('appearance.read')) return false
    const { revision } = await orca.host.call('appearance.read', {})
    const changed = revision !== observedRevision
    if (changed) {
      activeThemeId = null
      previousThemeId = null
      observedMode = null
      observedRevision = null
    }
    // A theme event can arrive before the renderer paints an apply that is already confirmed.
    if (!activeThemeId && panel && (panel.mode === 'light' || panel.mode === 'dark')) {
      const hadPrevious = previousThemeId !== null
      observedMode = panel.mode
      observedRevision = revision
      previousThemeId = null
      activeThemeId = EYECARE_THEMES.find((theme) =>
        theme.mode === panel.mode && theme.swatches.background === panel.background &&
        theme.swatches.foreground === panel.foreground
      )?.id ?? null
      return changed || hadPrevious || activeThemeId !== null
    }
    return changed
  }

  const applyAppearanceOnce = async (artifacts: ArtifactPair): Promise<string> => {
    const { revision } = await orca.host.call('appearance.read', {})
    const result = await orca.host.call('appearance.apply', {
      expectedRevision: revision,
      app: artifacts.app,
      terminal: artifacts.terminal
    })
    return result.revision
  }

  /** Runs inside `enqueue` so concurrent switches always see the latest state. */
  const applyThemeLocked = async (target: EyeCareThemeMeta): Promise<ApplyOutcome> => {
    if (!switchingEnabled) {
      throw new Error(preferZh() ? '请先在画廊中启用一键切换。' : 'Enable switching in the EyeCare gallery first.')
    }
    if (!canApplyAppearance()) {
      const msg = preferZh()
        ? `当前 Orca 版本或权限不支持一键切换外观，需要 Orca >= ${MIN_ORCA_VERSION} 且授予 appearance:write；你也可以在「设置 → 外观」中手动选择。`
        : `Instant switching requires Orca >= ${MIN_ORCA_VERSION} with appearance:write granted. You can still select presets manually in Settings → Appearance.`
      lastError = msg
      await syncStatusBar()
      broadcastState()
      return { ok: false, error: msg, snapshot: buildSnapshot() }
    }

    try {
      const artifacts = loadThemeArtifacts(target)
      let appliedRevision: string
      try {
        appliedRevision = await applyAppearanceOnce(artifacts)
      } catch (error) {
        if (errorCodeOf(error) === 'conflict') {
          appliedRevision = await applyAppearanceOnce(artifacts)
        } else {
          throw error
        }
      }

      activeThemeId = target.id
      observedRevision = appliedRevision
      observedMode = target.mode
      previousThemeId = null
      if (target.mode === 'light') {
        lastLightId = target.id
      } else {
        lastDarkId = target.id
      }
      lastError = null

      await orca.storage.set(STORAGE_KEY_SELECTION, {
        id: target.id, revision: appliedRevision, light: lastLightId, dark: lastDarkId
      }).catch((error) => {
        lastError = (preferZh() ? '已切换，但未能保存历史。' : 'Applied, but could not save history. ') + errorMessageOf(error)
      })

      await syncStatusBar()
      broadcastState()
      return { ok: true, theme: target, snapshot: buildSnapshot() }
    } catch (error) {
      const rawMessage = errorMessageOf(error)
      const hint =
        /invalid appearance artifact/i.test(rawMessage)
          ? preferZh()
            ? `（请升级 Orca 至 >= ${MIN_ORCA_VERSION}）`
            : ` (requires Orca >= ${MIN_ORCA_VERSION})`
          : ''
      const message = `${rawMessage}${hint}`
      lastError = message
      orca.log(`applyTheme(${target.id}) failed: ${message}`)
      await syncStatusBar()
      broadcastState()
      return { ok: false, error: message, snapshot: buildSnapshot() }
    }
  }

  const applyThemeById = (themeId: string): Promise<ApplyOutcome> =>
    enqueue(async () => {
      const target = findThemeById(themeId)
      if (!target) {
        const err = new Error(`Unknown EyeCare theme: ${themeId}`) as Error & { code?: string }
        err.code = 'invalid_params'
        throw err
      }
      return applyThemeLocked(target)
    })

  const cycleTheme = (scopeOverride?: CycleScope): Promise<ApplyOutcome> =>
    enqueue(async () => {
      await reconcileExternalAppearance()
      const scope = scopeOverride ?? cycleScope
      const next = pickNextTheme(activeThemeId ?? previousThemeId, scope)
      return applyThemeLocked(next)
    })

  const toggleDayNight = (panel?: PanelAppearance): Promise<ApplyOutcome> =>
    enqueue(async () => {
      await reconcileExternalAppearance(panel)
      const mode = findThemeById(activeThemeId)?.mode ?? observedMode ?? findThemeById(previousThemeId)?.mode
      if (!mode) {
        await syncStatusBar()
        throw new Error(preferZh() ? '请打开画廊确认当前明暗模式。' : 'Open the gallery to identify the current mode.')
      }
      const targetId = mode === 'light' ? lastDarkId : lastLightId
      const target = findThemeById(targetId) ?? EYECARE_THEMES[0]!
      return applyThemeLocked(target)
    })

  const formatCommandOutcome = (outcome: ApplyOutcome): string => {
    if (!outcome.ok) {
      throw new Error(`EyeCare: ${outcome.error}`)
    }
    return `EyeCare: ${themeFullName(outcome.theme)}`
  }

  await Promise.all([readSettings(), readStorage()])
  let checking = false
  const timer = setInterval(() => {
    if (checking || !observedRevision) return
    checking = true
    void enqueue(async () => {
      if (await reconcileExternalAppearance()) {
        await syncStatusBar()
        broadcastState()
      }
    }).catch((error) => orca.log(errorMessageOf(error))).finally(() => { checking = false })
  }, 5000)
  disposables.push({ dispose: () => clearInterval(timer) })

  // Panel bridge handlers.
  disposables.push(
    orca.panels.handle('eyecare.getState', (panel) =>
      enqueue(async () => {
        await readSettings()
        const drifted = await reconcileExternalAppearance(panel)
        if (drifted) {
          await syncStatusBar()
        }
        return buildSnapshot()
      })
    ),
    orca.panels.handle('eyecare.applyTheme', async (input) => {
      const outcome = await applyThemeById(input.themeId)
      return outcome.snapshot
    }),
    orca.panels.handle('eyecare.cycleTheme', async (input) => {
      const outcome = await cycleTheme(input?.scope)
      return outcome.snapshot
    }),
    orca.panels.handle('eyecare.toggleDayNight', async (panel) => {
      const outcome = await toggleDayNight(panel)
      return outcome.snapshot
    }),
    orca.panels.handle('eyecare.setCycleScope', (input) =>
      enqueue(async () => {
        const scope = normalizeCycleScope(input.scope)
        await orca.settings.set('cycleScope', scope)
        cycleScope = scope
        lastError = null
        await syncStatusBar()
        broadcastState()
        return buildSnapshot()
      })
    ),
    orca.panels.handle('eyecare.enableSwitching', () =>
      enqueue(async () => {
        await orca.storage.set(STORAGE_KEY_ENABLED, true)
        switchingEnabled = true
        await syncStatusBar()
        broadcastState()
        return buildSnapshot()
      })
    )
  )

  const openGallery = async (): Promise<void> => {
    if (openInFlight) return
    openInFlight = true
    try {
      await openGalleryPanel()
    } finally {
      openInFlight = false
    }
  }
  const runSwitch = async (action: () => Promise<ApplyOutcome>): Promise<string> => {
    if (!switchingEnabled) {
      await openGallery()
      return preferZh() ? '请在画廊确认后再选择主题。' : 'Enable switching in the gallery, then choose a theme.'
    }
    return formatCommandOutcome(await action())
  }
  disposables.push(
    orca.commands.register('cycle-theme', () => runSwitch(cycleTheme)),
    orca.commands.register('toggle-day-night', () => runSwitch(toggleDayNight)),
    orca.commands.register('open-gallery', openGallery)
  )
  for (const theme of EYECARE_THEMES) {
    disposables.push(
      orca.commands.register(`apply-${theme.id}`, () => runSwitch(() => applyThemeById(theme.id)))
    )
  }

  if (typeof orca.settings?.onDidChange === 'function') {
    disposables.push(
      orca.settings.onDidChange(() => {
        void enqueue(async () => {
          await readSettings()
          await syncStatusBar()
          broadcastState()
        })
      })
    )
  }

  await syncStatusBar()
}

export function deactivate(): void {
  for (const disposable of disposables) {
    try {
      disposable.dispose()
    } catch {
      // Ignore cleanup errors during shutdown.
    }
  }
  disposables = []
}
