import type { EyeCareStateSnapshot, PanelAppearance } from '../src/protocol.ts'
import type { CycleScope, EyeCareThemeMeta } from '../src/themes-catalog.ts'

type UiLang = 'zh' | 'en'
type FilterMode = 'all' | 'light' | 'dark'
type LoadStatus = 'loading' | 'ready' | 'error'

const COPY = {
  zh: {
    title: 'EyeCare 护眼主题',
    dayNightTitle: '一键切换日间 / 夜间护眼主题',
    cycleTitle: '切换到下一款护眼主题',
    langButton: 'EN',
    filterAll: '全部',
    filterLight: '浅色',
    filterDark: '暗色',
    scopeLabel: '状态栏轮换范围',
    scopeAll: '全部',
    scopeLight: '仅浅色',
    scopeDark: '仅暗色',
    modeLight: '浅色',
    modeDark: '暗色',
    active: '当前使用',
    last: '上次',
    preview: '仅预览',
    star: '在 GitHub 上点星',
    repoUrl: '复制仓库地址，在浏览器中打开',
    switching: '一键切换',
    enabled: '已开启',
    disabled: '已关闭',
    previewTip: '当前仅供预览，状态栏轮换按钮已隐藏。',
    switchingTip: '切换会清除对应模式的终端自定义颜色，请先备份。',
    footerTip:
      '在「设置 → 外观 → 图标主题」中选择 EyeCare Soft Icons 可搭配柔光图标。',
    loadingError: '无法连接 EyeCare 插件后台，请确认插件已启用后重试。',
    unavailable: '此宿主不支持一键切换，请在「设置 → 外观」中选择主题。',
    retry: '重新连接'
  },
  en: {
    title: 'EyeCare Themes',
    dayNightTitle: 'Toggle Day / Night preset',
    cycleTitle: 'Switch to next theme',
    langButton: '中',
    filterAll: 'All',
    filterLight: 'Light',
    filterDark: 'Dark',
    scopeLabel: 'Status bar cycle',
    scopeAll: 'All',
    scopeLight: 'Light',
    scopeDark: 'Dark',
    modeLight: 'Light',
    modeDark: 'Dark',
    active: 'Active',
    last: 'Last',
    preview: 'Preview',
    star: 'Star on GitHub',
    repoUrl: 'Copy the repository URL to open it in a browser',
    switching: 'Quick switching',
    enabled: 'On',
    disabled: 'Off',
    previewTip: 'Preview only. The status bar cycle button is hidden.',
    switchingTip: 'Switching clears custom terminal colors for that mode.',
    footerTip:
      'For matching icons, select EyeCare Soft Icons in Settings → Appearance.',
    loadingError: 'Could not reach the EyeCare worker. Make sure the plugin is enabled and try again.',
    unavailable: 'Switching is unavailable here. Select a preset in Settings → Appearance.',
    retry: 'Retry'
  }
} as const

let uiLang: UiLang = /^zh\b/i.test(orca.locale || navigator.language || '') ? 'zh' : 'en'
let filterMode: FilterMode = 'all'
let loadStatus: LoadStatus = 'loading'
let loadError: string | null = null
let state: EyeCareStateSnapshot | null = null
let busy = false

const elTitle = document.getElementById('panel-title')!
const elCount = document.getElementById('preset-count')!
const elBtnDayNight = document.getElementById('btn-day-night') as HTMLButtonElement
const elBtnCycle = document.getElementById('btn-cycle') as HTMLButtonElement
const elBtnLang = document.getElementById('btn-lang') as HTMLButtonElement
const elScopeLabel = document.getElementById('scope-label')!
const elBanner = document.getElementById('status-banner')!
const elSwitching = document.getElementById('switching-controls')!
const elSwitch = document.getElementById('btn-switching') as HTMLButtonElement
const elSwitchLabel = document.getElementById('switching-label')!
const elSwitchState = document.getElementById('switching-state')!
const elSwitchNote = document.getElementById('switching-note')!
const elScopeRow = document.getElementById('scope-row')!
const elList = document.getElementById('theme-list')!
const elStar = document.getElementById('btn-star') as HTMLButtonElement
const elStarLabel = document.getElementById('star-label')!
const elRepoUrl = document.getElementById('repo-url') as HTMLInputElement
const elFooterTip = document.getElementById('footer-tip')!

const filterButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-filter]'))
const scopeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-scope]'))

function t() {
  return COPY[uiLang]
}

function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function renderMiniIde(theme: EyeCareThemeMeta): HTMLElement {
  const s = theme.swatches
  const ide = createEl('div', 'mini-ide')
  ide.style.background = s.background

  const sidebar = createEl('div', 'mini-sidebar')
  sidebar.style.background = s.sidebar
  const barWidths = ['76%', '62%', '84%', '54%']
  barWidths.forEach((width, index) => {
    const bar = createEl('span', index === 1 ? 'mini-side-bar is-accent' : 'mini-side-bar')
    bar.style.width = width
    bar.style.background = index === 1 ? s.primary : s.muted
    sidebar.appendChild(bar)
  })

  const editor = createEl('div', 'mini-editor')
  editor.style.background = s.editor

  const lines = createEl('div', 'mini-code-lines')
  const rows: Array<Array<{ width: string; color: string }>> = [
    [
      { width: '22%', color: s.keyword },
      { width: '30%', color: s.func },
      { width: '24%', color: s.foreground }
    ],
    [
      { width: '14%', color: s.muted },
      { width: '40%', color: s.string },
      { width: '18%', color: s.primary }
    ],
    [
      { width: '26%', color: s.foreground },
      { width: '32%', color: s.muted }
    ]
  ]
  for (const rowSpec of rows) {
    const row = createEl('div', 'mini-code-row')
    for (const tok of rowSpec) {
      const span = createEl('span', 'mini-tok')
      span.style.width = tok.width
      span.style.background = tok.color
      row.appendChild(span)
    }
    lines.appendChild(row)
  }

  const termStrip = createEl('div', 'mini-term-strip')
  for (const dotColor of s.terminal) {
    const dot = createEl('span', 'mini-dot')
    dot.style.background = dotColor
    termStrip.appendChild(dot)
  }

  editor.append(lines, termStrip)
  ide.append(sidebar, editor)
  return ide
}

function renderCard(theme: EyeCareThemeMeta, isActive: boolean): HTMLButtonElement {
  const strings = t()
  const card = createEl('button', 'theme-card')
  card.type = 'button'
  card.dataset.themeId = theme.id
  card.disabled = !state?.switchingEnabled || !state.canApplyAppearance
  card.setAttribute('aria-disabled', String(card.disabled || busy))
  card.dataset.active = String(isActive)
  card.setAttribute('aria-pressed', String(isActive))

  const preview = renderMiniIde(theme)

  const header = createEl('div', 'card-header')
  const titleGroup = createEl('div', 'card-title-group')
  const primaryTitle = uiLang === 'zh' ? theme.nameZh : theme.nameEn
  const secondaryTitle = uiLang === 'zh' ? theme.nameEn : theme.nameZh
  titleGroup.append(
    createEl('span', 'card-title', primaryTitle),
    createEl('span', 'card-subtitle', secondaryTitle)
  )

  const badges = createEl('div', 'card-badges')
  if (isActive) {
    badges.appendChild(createEl('span', 'badge is-active', strings.active))
  } else if (theme.id === state?.previousThemeId) {
    badges.appendChild(createEl('span', 'badge is-last', strings.last))
  } else if (!card.disabled) {
    const careText = uiLang === 'zh' ? theme.careBadgeZh : theme.careBadgeEn
    badges.appendChild(createEl('span', 'badge', careText))
  }
  const mode = theme.mode === 'light' ? strings.modeLight : strings.modeDark
  badges.appendChild(createEl('span', 'badge', card.disabled ? strings.preview : mode))
  card.setAttribute('aria-describedby', state?.canApplyAppearance ? 'switching-note' : 'status-banner')

  header.append(titleGroup, badges)

  const desc = createEl('p', 'card-desc', uiLang === 'zh' ? theme.taglineZh : theme.taglineEn)

  card.append(preview, header, desc)
  card.addEventListener('click', () => {
    void runAction(() => orca.plugin.request('eyecare.applyTheme', { themeId: theme.id }))
  })
  return card
}

function render(): void {
  const strings = t()
  const isReady = loadStatus === 'ready' && state !== null
  const controlsDisabled = !isReady || busy
  document.documentElement.lang = uiLang

  elTitle.textContent = strings.title
  elTitle.title = strings.title
  elBtnDayNight.title = strings.dayNightTitle
  elBtnDayNight.setAttribute('aria-label', strings.dayNightTitle)
  elBtnCycle.title = strings.cycleTitle
  elBtnCycle.setAttribute('aria-label', strings.cycleTitle)
  elBtnLang.textContent = strings.langButton
  elScopeLabel.textContent = strings.scopeLabel
  elFooterTip.textContent = strings.footerTip
  elStarLabel.textContent = strings.star
  elRepoUrl.setAttribute('aria-label', strings.repoUrl)

  const themes = state?.themes ?? []
  const lightCount = themes.filter((item) => item.mode === 'light').length
  const darkCount = themes.filter((item) => item.mode === 'dark').length

  elCount.textContent = isReady ? String(themes.length) : '—'

  for (const btn of filterButtons) {
    const key = btn.dataset.filter as FilterMode
    const active = key === filterMode
    btn.dataset.active = String(active)
    btn.setAttribute('aria-pressed', String(active))
    if (key === 'all') btn.textContent = isReady ? `${strings.filterAll} (${themes.length})` : strings.filterAll
    if (key === 'light') btn.textContent = isReady ? `${strings.filterLight} (${lightCount})` : strings.filterLight
    if (key === 'dark') btn.textContent = isReady ? `${strings.filterDark} (${darkCount})` : strings.filterDark
  }

  const available = isReady && !!state?.canApplyAppearance
  const enabled = available && !!state?.switchingEnabled
  elSwitching.hidden = !available
  elSwitch.setAttribute('aria-checked', String(enabled))
  elSwitch.setAttribute('aria-disabled', String(controlsDisabled))
  elSwitchLabel.textContent = strings.switching
  elSwitchState.textContent = enabled ? strings.enabled : strings.disabled
  elSwitchNote.textContent = enabled ? strings.switchingTip : strings.previewTip
  elScopeRow.hidden = !enabled
  elBtnDayNight.hidden = !enabled
  elBtnCycle.hidden = !enabled

  const currentScope = state?.cycleScope ?? 'all'
  for (const btn of scopeButtons) {
    const key = btn.dataset.scope as CycleScope
    btn.dataset.active = String(key === currentScope)
    btn.disabled = controlsDisabled || !enabled
    btn.setAttribute('aria-pressed', String(key === currentScope))
    if (key === 'all') btn.textContent = strings.scopeAll
    if (key === 'light') btn.textContent = strings.scopeLight
    if (key === 'dark') btn.textContent = strings.scopeDark
  }

  elBtnDayNight.disabled = controlsDisabled || !enabled
  elBtnCycle.disabled = elBtnDayNight.disabled

  const bannerMessage = loadStatus === 'error'
    ? loadError || strings.loadingError
    : state && !state.canApplyAppearance ? strings.unavailable : state?.lastError
  if (bannerMessage) {
    elBanner.textContent = bannerMessage
    elBanner.hidden = false
  } else {
    elBanner.textContent = ''
    elBanner.hidden = true
  }

  if (loadStatus === 'loading') {
    const frag = document.createDocumentFragment()
    for (let i = 0; i < 3; i += 1) {
      frag.appendChild(createEl('div', 'skeleton-card'))
    }
    elList.replaceChildren(frag)
    return
  }

  if (loadStatus === 'error' || !state) {
    const card = createEl('div', 'state-card')
    card.appendChild(createEl('p', 'state-card-text', strings.loadingError))
    const retry = createEl('button', 'retry-btn', strings.retry)
    retry.type = 'button'
    retry.addEventListener('click', () => {
      void syncFromWorker()
    })
    card.appendChild(retry)
    elList.replaceChildren(card)
    return
  }

  const visibleThemes =
    filterMode === 'all' ? themes : themes.filter((item) => item.mode === filterMode)

  const fragment = document.createDocumentFragment()
  for (const theme of visibleThemes) {
    fragment.appendChild(renderCard(theme, theme.id === state.activeThemeId))
  }
  const focused = document.activeElement
  const focusId = focused instanceof HTMLElement && elList.contains(focused)
    ? focused.dataset.themeId : undefined
  elList.replaceChildren(fragment)
  if (focusId) {
    elList.querySelector<HTMLButtonElement>(`[data-theme-id="${CSS.escape(focusId)}"]`)?.focus({ preventScroll: true })
  }
}

function panelAppearance(): PanelAppearance | undefined {
  const root = document.documentElement.classList
  const mode = root.contains('dark') ? 'dark' : root.contains('light') ? 'light' : null
  const style = getComputedStyle(document.body)
  if (!mode || !style.getPropertyValue('--orca-background') || !style.getPropertyValue('--orca-foreground')) {
    return undefined
  }
  const hex = (color: string): string => {
    const value = color.trim().toLowerCase()
    const rgb = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*1(?:\.0+)?)?\)$/.exec(value)
    const srgb = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ 1)?\)$/.exec(value)
    const channels = rgb ?? srgb
    if (!channels) return value
    return '#' + channels.slice(1).map((n) =>
      Math.round(Number(n) * (srgb ? 255 : 1)).toString(16).padStart(2, '0')
    ).join('')
  }
  return { mode, background: hex(style.backgroundColor), foreground: hex(style.color) }
}

let syncPending = false
let syncing = false
let themeFrame = 0

function scheduleThemeSync(): void {
  if (syncing) {
    syncPending = true
    return
  }
  if (loadStatus !== 'ready' || themeFrame) return
  themeFrame = requestAnimationFrame(() => {
    themeFrame = 0
    void syncFromWorker()
  })
}

async function syncFromWorker(): Promise<void> {
  syncing = true
  if (!state) {
    loadStatus = 'loading'
    loadError = null
    render()
  }
  try {
    state = await orca.plugin.request('eyecare.getState', panelAppearance())
    loadStatus = 'ready'
    loadError = null
  } catch (error) {
    if (!state) {
      loadStatus = 'error'
      loadError = error instanceof Error && error.message ? error.message : t().loadingError
    }
  } finally {
    syncing = false
  }
  render()
  if (syncPending) {
    syncPending = false
    scheduleThemeSync()
  }
}

async function runAction(action: () => Promise<EyeCareStateSnapshot>): Promise<void> {
  if (busy || loadStatus !== 'ready' || !state) return
  busy = true
  render()
  try {
    state = await action()
  } catch (error) {
    state = { ...state, lastError: error instanceof Error ? error.message : String(error) }
  } finally {
    busy = false
    render()
  }
}

elStar.addEventListener('click', async () => {
  elRepoUrl.hidden = true
  try {
    const result = await orca.shell?.openExternal(elRepoUrl.defaultValue)
    if (result?.opened || result?.reason === 'cancelled') return
  } catch {
    // Browser clients and restricted frames can still offer the address for copying.
  }
  elRepoUrl.hidden = false
  elRepoUrl.focus()
  elRepoUrl.select()
})

elBtnCycle.addEventListener('click', () => {
  void runAction(() => orca.plugin.request('eyecare.cycleTheme', {}))
})

elBtnDayNight.addEventListener('click', () => {
  void runAction(() => orca.plugin.request('eyecare.toggleDayNight', panelAppearance()))
})

elSwitch.addEventListener('click', () => {
  if (!state?.canApplyAppearance) return
  const enabled = !state.switchingEnabled
  void runAction(() => orca.plugin.request('eyecare.setSwitching', { enabled }))
})

elBtnLang.addEventListener('click', () => {
  uiLang = uiLang === 'zh' ? 'en' : 'zh'
  void orca.storage.set('panelLang', uiLang).catch(() => undefined)
  render()
})

for (const btn of filterButtons) {
  btn.addEventListener('click', () => {
    filterMode = (btn.dataset.filter as FilterMode) || 'all'
    render()
  })
}

for (const btn of scopeButtons) {
  btn.addEventListener('click', () => {
    const scope = (btn.dataset.scope as CycleScope) || 'all'
    void runAction(() => orca.plugin.request('eyecare.setCycleScope', { scope }))
  })
}

orca.plugin.on('eyecare.state', (next) => {
  state = next as EyeCareStateSnapshot
  loadStatus = 'ready'
  loadError = null
  render()
})

orca.on('theme', scheduleThemeSync)

// Each desktop page gets a new identity even if Orca reuses the panel session.
if (orca.shell) {
  const instance = orca.plugin.request('eyecare.galleryReady', { started: performance.timeOrigin }).catch(() => null)
  orca.plugin.on('eyecare.probeGallery', async (probe) => {
    const id = await instance
    if (id !== null && document.visibilityState === 'visible') {
      await orca.plugin.request('eyecare.galleryVisible', { instance: id, probe }).catch(() => undefined)
    }
  })
}

async function init(): Promise<void> {
  try {
    const savedLang = await orca.storage.get('panelLang')
    if (savedLang === 'zh' || savedLang === 'en') {
      uiLang = savedLang
    }
  } catch {
    // Default from locale.
  }

  await syncFromWorker()
}

void init()
