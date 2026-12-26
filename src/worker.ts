import { readFileSync } from 'node:fs'
import type { Disposable, OrcaWorkerApi } from 'orca/worker'
import { GallerySession } from './gallery-session.ts'
import { openGalleryPanel, PANEL_ID } from './open-panel.ts'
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
const SWITCHING_KEY = 'switchingEnabled'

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
  let fixedMode = false
  let observedRevision: string | null = null
  let observedMode: PanelAppearance['mode'] | null = null
  let lastCycleThemeId: string | null = null
  let lastLightId = DEFAULT_LIGHT_ID
  let lastDarkId = DEFAULT_DARK_ID
  let cycleScope: CycleScope = 'all'
  let statusBarLanguage: StatusBarLanguage = 'auto'
  let switchingEnabled = false
  let lastError: string | null = null
  let queueTail: Promise<unknown> = Promise.resolve()
  let galleryFallback = false
  let switchGeneration = 0
  let pendingOpen: { hideOnReady: boolean } | null = null
  const gallery = new GallerySession()
  let galleryError: string | null = null
  let probeId = 0
  let pendingProbe: ((instance: number | null) => void) | undefined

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
    previousThemeId: activeThemeId ? null : lastCycleThemeId,
    lastLightId,
    lastDarkId,
    cycleScope,
    statusBarLanguage,
    canApplyAppearance: canApplyAppearance(),
    switchingEnabled,
    lastError: [galleryError, lastError].filter(Boolean).join(' ') || null
  })

  const broadcastState = (): void => {
    try {
      orca.panels.post('eyecare.state', buildSnapshot())
    } catch {
      // No open panel or host dropped fire-and-forget post.
    }
  }

  const galleryHint = (): string => preferZh()
    ? '请点击右侧栏的 EyeCare 图标打开画廊。' + (switchingEnabled ? '' : '请先启用一键切换。')
    : 'Open EyeCare in the right sidebar.' + (switchingEnabled ? '' : ' Enable switching there first.')

  const syncStatusBar = async (): Promise<void> => {
    if (!orca.host.has('statusBar.update')) return

    const current = findThemeById(activeThemeId)
    const previous = findThemeById(lastCycleThemeId)
    const next = pickNextTheme(lastCycleThemeId, cycleScope)
    const zh = preferZh()

    const cycleText = current
      ? themeLabel(current)
      : previous
        ? (zh ? '上次·' : 'Last · ') + themeLabel(previous)
        : zh ? '护眼切换' : 'Next theme'
    const cycleTooltip = zh
      ? `切换到「${next.nameZh}」。切换会清除对应模式的终端自定义颜色，请先备份。`
      : `Apply ${next.nameEn}. Back up custom terminal colors first. Switching clears them for that mode.`
    const errorHint = zh ? '上次操作遇到问题，请打开画廊查看详情。' : 'See the gallery for the last error. '

    const galleryText = galleryFallback
      ? (zh ? '右侧栏 → EyeCare' : 'Right sidebar → EyeCare')
      : (zh ? '护眼主题' : 'EyeCare')
    const galleryTooltip = galleryFallback ? galleryHint() : zh
      ? '打开护眼主题画廊，再点一次收起由此打开的画廊'
      : 'Open EyeCare. Click again to hide a gallery opened here.'

    try {
      await Promise.all([
        orca.host.call('statusBar.update', {
          id: 'cycle-theme',
          visible: switchingEnabled && canApplyAppearance(),
          icon: lastError ? 'warning' : 'refresh',
          tone: lastError ? 'warning' : 'neutral',
          text: cycleText,
          tooltip: lastError ? errorHint + cycleTooltip : cycleTooltip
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
      const [selection, enabled, backup] = await Promise.all([
        orca.storage.get(STORAGE_KEY_SELECTION),
        orca.storage.get(SWITCHING_KEY),
        orca.settings.get(SWITCHING_KEY)
      ])
      // Orca can report a damaged store as empty. An opt-out in either file wins.
      const missing = enabled == null && !(await orca.storage.keys()).includes(SWITCHING_KEY)
      switchingEnabled = (enabled === true || missing) && (backup === undefined || backup === true)
      if (enabled === false && backup === undefined) {
        await orca.settings.set(SWITCHING_KEY, false).catch((error) =>
          orca.log(`Could not back up preview mode: ${errorMessageOf(error)}`)
        )
      }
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

      // History guides cycling, but only a matching revision can confirm a selection.
      lastCycleThemeId = saved.id
      if (orca.host.has('appearance.read')) {
        const { revision } = await orca.host.call('appearance.read', {})
        observedRevision = revision
        if (saved.revision === revision) {
          activeThemeId = saved.id
          fixedMode = 'fixedMode' in saved && saved.fixedMode === true
        }
      }
    } catch (error) {
      orca.log(`Could not restore EyeCare history: ${errorMessageOf(error)}`)
    }
  }

  const rememberTheme = async (theme: EyeCareThemeMeta, revision: string, fixed: boolean): Promise<void> => {
    fixedMode = fixed
    activeThemeId = theme.id
    lastCycleThemeId = theme.id
    observedMode = theme.mode
    observedRevision = revision
    if (theme.mode === 'light') lastLightId = theme.id
    else lastDarkId = theme.id

    try {
      await orca.storage.set(STORAGE_KEY_SELECTION, {
        id: theme.id, revision, fixedMode, light: lastLightId, dark: lastDarkId
      })
    } catch (error) {
      lastError = (preferZh() ? '未能保存主题历史。' : 'Could not save theme history. ') + errorMessageOf(error)
    }
  }

  const resetObservation = (revision: string | null): void => {
    activeThemeId = null
    observedMode = null
    fixedMode = false
    observedRevision = revision
  }

  const reconcileExternalAppearance = async (
    panel?: PanelAppearance
  ): Promise<{ changed: boolean; revision?: string; error?: string }> => {
    if (!orca.host.has('appearance.read')) return { changed: false }
    let revision: string
    try {
      revision = (await orca.host.call('appearance.read', {})).revision
    } catch (error) {
      const message = errorMessageOf(error)
      orca.log(`appearance.read failed: ${message}`)
      return { changed: false, error: message }
    }
    const changed = revision !== observedRevision
    if (changed) resetObservation(revision)
    // A fixed-mode apply can precede repaint. System mode can change without a new revision.
    if (!fixedMode && panel && (panel.mode === 'light' || panel.mode === 'dark')) {
      const matched = EYECARE_THEMES.find((theme) =>
        theme.mode === panel.mode && theme.swatches.background === panel.background &&
        theme.swatches.foreground === panel.foreground
      )
      const selectionChanged = (matched?.id ?? null) !== activeThemeId
      observedMode = panel.mode
      if (!matched) activeThemeId = null
      else if (selectionChanged) await rememberTheme(matched, revision, false)
      return { changed: changed || selectionChanged, revision }
    }
    return { changed, revision }
  }

  const switchFailure = async (message: string): Promise<ApplyOutcome> => {
    lastError = message
    await syncStatusBar()
    broadcastState()
    return { ok: false, error: message, snapshot: buildSnapshot() }
  }

  const conflictMessage = (): string => preferZh()
    ? '外观设置已更改，已取消排队中的切换。请核对终端自定义颜色后重新选择主题。'
    : 'Appearance changed. Pending switches cancelled. Review custom terminal colors before choosing a theme again.'

  const enqueueSwitch = (task: () => Promise<ApplyOutcome>): Promise<ApplyOutcome> => {
    const generation = switchGeneration
    return enqueue<ApplyOutcome>(async () => {
      if (generation !== switchGeneration) {
        return { ok: false, error: conflictMessage(), snapshot: buildSnapshot() }
      }
      if (!switchingEnabled) {
        throw new Error(preferZh() ? '请先在画廊中启用一键切换。' : 'Enable switching in the EyeCare gallery first.')
      }
      return task()
    })
  }

  const applyThemeLocked = async (target: EyeCareThemeMeta, revision?: string): Promise<ApplyOutcome> => {
    if (!canApplyAppearance()) {
      const msg = preferZh()
        ? `当前 Orca 版本或权限不支持一键切换外观，需要 Orca >= ${MIN_ORCA_VERSION} 且授予 appearance:write；你也可以在「设置 → 外观」中手动选择。`
        : `Instant switching requires Orca >= ${MIN_ORCA_VERSION} with appearance:write granted. You can still select presets manually in Settings → Appearance.`
      return switchFailure(msg)
    }

    try {
      const expectedRevision = revision ?? (await orca.host.call('appearance.read', {})).revision
      const applied = await orca.host.call('appearance.apply', {
        expectedRevision,
        ...loadThemeArtifacts(target)
      })
      lastError = null
      galleryError = null
      await rememberTheme(target, applied.revision, true)
      await syncStatusBar()
      broadcastState()
      return { ok: true, theme: target, snapshot: buildSnapshot() }
    } catch (error) {
      if (errorCodeOf(error) === 'conflict') {
        switchGeneration++
        resetObservation(null)
        return switchFailure(conflictMessage())
      }
      const rawMessage = errorMessageOf(error)
      const hint =
        /invalid appearance artifact/i.test(rawMessage)
          ? preferZh()
            ? `（请升级 Orca 至 >= ${MIN_ORCA_VERSION}）`
            : ` (requires Orca >= ${MIN_ORCA_VERSION})`
          : ''
      const message = `${rawMessage}${hint}`
      orca.log(`applyTheme(${target.id}) failed: ${message}`)
      return switchFailure(message)
    }
  }

  const applyThemeById = (themeId: string): Promise<ApplyOutcome> =>
    enqueueSwitch(async () => {
      const target = findThemeById(themeId)
      if (!target) {
        const err = new Error(`Unknown EyeCare theme: ${themeId}`) as Error & { code?: string }
        err.code = 'invalid_params'
        throw err
      }
      return applyThemeLocked(target)
    })

  const cycleTheme = (scopeOverride?: CycleScope): Promise<ApplyOutcome> =>
    enqueueSwitch(async () => {
      const { error, revision } = await reconcileExternalAppearance()
      if (error !== undefined) return switchFailure(error)
      const scope = scopeOverride ?? cycleScope
      const next = pickNextTheme(lastCycleThemeId, scope)
      return applyThemeLocked(next, revision)
    })

  const toggleDayNight = (panel?: PanelAppearance): Promise<ApplyOutcome> =>
    enqueueSwitch(async () => {
      const { error, revision } = await reconcileExternalAppearance(panel)
      if (error !== undefined) return switchFailure(error)
      const mode = findThemeById(activeThemeId)?.mode ?? observedMode
      if (!mode) {
        return switchFailure(preferZh()
          ? '无法确认当前明暗模式。请在画廊中点击日夜切换。'
          : 'Current mode unknown. Use Day/Night in the gallery.')
      }
      const targetId = mode === 'light' ? lastDarkId : lastLightId
      const target = findThemeById(targetId) ?? EYECARE_THEMES[0]!
      return applyThemeLocked(target, revision)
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
    if (checking || !observedRevision || !activeThemeId) return
    checking = true
    void enqueue(async () => {
      if ((await reconcileExternalAppearance()).changed) {
        await syncStatusBar()
        broadcastState()
      }
    }).catch((error) => orca.log(errorMessageOf(error))).finally(() => { checking = false })
  }, 5000)
  disposables.push({ dispose: () => clearInterval(timer) })

  disposables.push(
    orca.panels.handle('eyecare.getState', (panel) =>
      enqueue(async () => {
        await readSettings()
        const { changed } = await reconcileExternalAppearance(panel)
        if (changed || galleryFallback) {
          galleryFallback = false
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
        galleryError = null
        await syncStatusBar()
        broadcastState()
        return buildSnapshot()
      })
    ),
    orca.panels.handle('eyecare.setSwitching', (input) =>
      enqueue(async () => {
        const enabled = input?.enabled
        if (typeof enabled !== 'boolean') throw new Error('Expected a switching preference')
        const writes = await Promise.allSettled([
          orca.storage.set(SWITCHING_KEY, enabled),
          orca.settings.set(SWITCHING_KEY, enabled)
        ])
        const failed = writes.find((result) => result.status === 'rejected')
        switchingEnabled = enabled && !failed
        if (failed) {
          if (enabled) {
            await Promise.allSettled([
              orca.storage.set(SWITCHING_KEY, false),
              orca.settings.set(SWITCHING_KEY, false)
            ])
          }
          orca.log(`Could not save switching preference: ${errorMessageOf(failed.reason)}`)
          lastError = preferZh()
            ? '开关设置保存失败，当前仅供预览。请检查插件存储后重试。'
            : 'Could not save the switch. Preview only for now. Check plugin storage and retry.'
        } else {
          lastError = null
        }
        galleryError = null
        await syncStatusBar()
        broadcastState()
        return buildSnapshot()
      })
    )
  )

  const probeGallery = (): void => {
    try {
      orca.panels.post('eyecare.probeGallery', ++probeId)
    } catch {
      pendingProbe?.(null)
    }
  }

  disposables.push(
    orca.panels.handle('eyecare.galleryReady', (input, { panel }) => {
      if (panel.contributionId !== PANEL_ID) return 0
      galleryError = null
      const instance = gallery.ready(input?.started)
      if (pendingProbe) probeGallery()
      return instance
    }),
    orca.panels.handle('eyecare.galleryVisible', ({ instance, probe }, { panel }) => {
      if (panel.contributionId === PANEL_ID && probe === probeId && instance === gallery.current) {
        pendingProbe?.(instance)
      }
      return null
    }),
    { dispose: () => pendingProbe?.(null) }
  )

  // A closed tab can keep its session ID. Only the mounted page can answer a fresh probe.
  const visibleGallery = (): Promise<number | null> => new Promise((resolve) => {
    const timer = setTimeout(() => pendingProbe?.(null), gallery.remainingMountMs + 250)
    pendingProbe = (instance) => {
      clearTimeout(timer)
      pendingProbe = undefined
      resolve(instance)
    }
    if (gallery.current) probeGallery()
  })

  const openGallery = async (toggle = false): Promise<string | undefined> => {
    if (pendingOpen) {
      if (toggle) pendingOpen.hideOnReady = !pendingOpen.hideOnReady
      return
    }
    // Reopening a closed guest first waits for a visibility probe. Count clicks during that wait.
    const intent = { hideOnReady: false }
    pendingOpen = intent
    try {
      let visible = gallery.current || gallery.remainingMountMs > 0 ? await visibleGallery() : null
      if (visible === null) {
        // A timeout does not prove the old page was closed. Reopening it can be a no-op.
        await gallery.open(openGalleryPanel)
        if (!intent.hideOnReady) return
        visible = await visibleGallery()
        if (visible === null) return
        toggle = intent.hideOnReady
      } else {
        toggle = toggle !== intent.hideOnReady
      }

      if (toggle && orca.host.has('commands.run')) {
        try {
          await gallery.hideIfOwned(visible, () =>
            orca.host.call('commands.run', { action: 'sidebar.right.toggle' })
          )
          if (galleryError !== null) {
            galleryError = null
            broadcastState()
          }
        } catch (error) {
          orca.log(`EyeCare gallery hide failed: ${errorMessageOf(error)}`)
          if (visible !== gallery.current) return
          galleryError = preferZh()
            ? '收起画廊失败。请再次点击 EyeCare 按钮，或手动收起右侧栏。'
            : 'Could not hide the gallery. Click EyeCare again or collapse the sidebar manually.'
          broadcastState()
          return galleryError
        }
      }
      if (galleryFallback) {
        galleryFallback = false
        await syncStatusBar()
      }
    } catch (error) {
      orca.log(`EyeCare gallery command failed: ${errorMessageOf(error)}`)
      galleryFallback = true
      await syncStatusBar()
      return galleryHint()
    } finally {
      pendingOpen = null
    }
  }
  const runSwitch = async (action: () => Promise<ApplyOutcome>): Promise<string> => {
    if (!switchingEnabled) {
      const hint = await openGallery()
      return hint ?? (preferZh() ? '请在画廊打开「一键切换」后再选择主题。' : 'Enable switching in the gallery, then choose a theme.')
    }
    return formatCommandOutcome(await action())
  }
  disposables.push(
    orca.commands.register('cycle-theme', () => runSwitch(cycleTheme)),
    orca.commands.register('toggle-day-night', () => runSwitch(toggleDayNight)),
    orca.commands.register('open-gallery', () => openGallery(true))
  )
  // Keep existing shortcuts without turning each new preset into an approval change.
  const manifest = JSON.parse(readFileSync(new URL('../orca-plugin.json', import.meta.url), 'utf8'))
  for (const { id } of manifest.contributes.commands as { id: string }[]) {
    if (!id.startsWith('apply-')) continue
    const themeId = id.slice('apply-'.length)
    disposables.push(orca.commands.register(id, () => runSwitch(() => applyThemeById(themeId))))
  }

  if (typeof orca.settings?.onDidChange === 'function') {
    disposables.push(
      orca.settings.onDidChange((change) => {
        if (change?.key === SWITCHING_KEY) return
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
