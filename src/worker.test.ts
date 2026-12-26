import { readFileSync } from 'node:fs'
import { assert, hostError, mockHost, mountWorker, test } from 'orca/testing'
import { GallerySession } from './gallery-session.ts'
import { EYECARE_THEMES } from './themes-catalog.ts'
import * as worker from './worker.ts'

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '')
  assert.equal(clean.length, 6, `expected 6-digit hex color, got ${hex}`)
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16)
  ]
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((channel) => {
    const srgb = channel / 255
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA)
  const l2 = relativeLuminance(hexB)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

function revHex(n: number): string {
  return n.toString(16).padStart(64, '0')
}

test('theme pairs preserve readability of UI text, syntax and chromatic ANSI foregrounds', () => {
  const textPairs: ReadonlyArray<[string, string, number]> = [
    ['--background', '--foreground', 7.0],
    ['--background', '--muted-foreground', 4.5],
    ['--editor-surface', '--foreground', 7.0],
    ['--editor-surface', '--muted-foreground', 4.5],
    ['--editor-surface', '--text-link', 4.5],
    ['--card', '--card-foreground', 4.5],
    ['--popover', '--popover-foreground', 4.5],
    ['--primary', '--primary-foreground', 4.5],
    ['--secondary', '--secondary-foreground', 4.5],
    ['--muted', '--muted-foreground', 4.5],
    ['--accent', '--accent-foreground', 4.5],
    ['--sidebar', '--sidebar-foreground', 4.5],
    ['--sidebar-primary', '--sidebar-primary-foreground', 4.5],
    ['--sidebar-accent', '--sidebar-accent-foreground', 4.5],
    ['--worktree-sidebar', '--worktree-sidebar-foreground', 4.5],
    ['--worktree-sidebar-active', '--worktree-sidebar-foreground', 4.5],
    ['--host-badge', '--host-badge-foreground', 4.5],
    ['--tab-active', '--tab-active-foreground', 4.5],
    ['--tab-inactive', '--tab-inactive-foreground', 4.5],
    ['--tab-inactive', '--tab-active-foreground', 4.5],
    ['--chat-inline-code', '--chat-inline-code-foreground', 4.5],
    ['--chat-selection', '--chat-selection-foreground', 4.5],
    ['--text-link', '--theme-accent-foreground', 4.5],
    ['--editor-selection', '--foreground', 4.5],
    ['--diff-added-background', '--foreground', 4.5],
    ['--diff-removed-background', '--foreground', 4.5],
    ['--sidebar', '--git-decoration-added', 3.0],
    ['--sidebar', '--git-decoration-modified', 3.0],
    ['--sidebar', '--git-decoration-deleted', 3.0],
    ['--sidebar', '--git-decoration-renamed', 3.0],
    ['--sidebar', '--git-decoration-ignored', 3.0],
    ['--background', '--ring', 2.0]
  ]

  const terminalChromaticKeys = [
    'red',
    'green',
    'yellow',
    'blue',
    'magenta',
    'cyan',
    'brightBlack',
    'brightRed',
    'brightGreen',
    'brightYellow',
    'brightBlue',
    'brightMagenta',
    'brightCyan'
  ] as const

  for (const meta of EYECARE_THEMES) {
    const app = JSON.parse(
      readFileSync(new URL(`../${meta.appPath}`, import.meta.url), 'utf8')
    ) as {
      base: string
      tokens: Record<string, string>
      tokenColors: Array<{ name?: string; scope: string | string[]; settings: { foreground?: string } }>
    }
    const terminal = JSON.parse(
      readFileSync(new URL(`../${meta.terminalPath}`, import.meta.url), 'utf8')
    ) as { mode: string; terminal: Record<string, string> }

    assert.equal(app.base, meta.mode, `${meta.id}: app base must match catalog mode`)
    assert.equal(terminal.mode, meta.mode, `${meta.id}: terminal mode must match catalog mode`)
    assert.equal(
      terminal.terminal.background,
      app.tokens['--background'],
      `${meta.id}: terminal background should sync with app background`
    )

    for (const [surfaceKey, textKey, minRatio] of textPairs) {
      const surface = app.tokens[surfaceKey]!
      const text = app.tokens[textKey]!
      const ratio = contrastRatio(surface, text)
      assert.ok(
        ratio >= minRatio,
        `${meta.id}: contrast ${surfaceKey}(${surface}) vs ${textKey}(${text}) = ${ratio.toFixed(2)} < ${minRatio}`
      )
    }

    const surfaces = [
      '--editor-surface', '--editor-selection', '--accent',
      '--diff-added-background', '--diff-added-emphasis',
      '--diff-removed-background', '--diff-removed-emphasis'
    ]
    for (const rule of app.tokenColors) {
      const fg = rule.settings.foreground
      if (!fg) continue
      for (const key of surfaces) {
        const ratio = contrastRatio(app.tokens[key]!, fg)
        const min = key === '--editor-surface' && rule.name === 'Comments' ? 5 : 4.5
        assert.ok(
          ratio >= min,
          `${meta.id}: syntax ${rule.name ?? 'token'}(${fg}) on ${key} = ${ratio.toFixed(2)} < ${min}`
        )
      }
    }

    const termBg = terminal.terminal.background!
    for (const key of terminalChromaticKeys) {
      const color = terminal.terminal[key]!
      const ratio = contrastRatio(termBg, color)
      assert.ok(
        ratio >= 4.5,
        `${meta.id}: terminal ${key}(${color}) on ${termBg} = ${ratio.toFixed(2)} < 4.5`
      )
    }
  }
})

test('concurrent rapid cycle-theme and toggle-day-night calls serialize without dropping clicks', async () => {
  let rev = 1
  const appliedBackgrounds: string[] = []

  const host = mockHost({
    storage: { switchingEnabled: true },
    settings: { statusBarLanguage: 'en', cycleScope: 'all' },
    results: {
      'appearance.read': () => ({ revision: revHex(rev) }),
      'appearance.apply': async (params: unknown) => {
        await new Promise((resolve) => setTimeout(resolve, 1))
        const input = params as { app: string }
        const app = JSON.parse(input.app) as { base: 'light' | 'dark'; tokens: Record<string, string> }
        appliedBackgrounds.push(app.tokens['--background']!)
        rev += 1
        return {
          revision: revHex(rev),
          themeId: `plugin:local.eyecare-themes/runtime-${app.base}`,
          mode: app.base,
          delivery: 'published'
        }
      },
      'statusBar.update': () => ({ ok: true })
    }
  })

  const mounted = await mountWorker(worker, { host })
  try {
    const [r1, r2] = await Promise.all([
      mounted.command('cycle-theme'),
      mounted.command('cycle-theme')
    ])
    assert.match(String(r1), /Matcha Paper/)
    assert.match(String(r2), /Warm Parchment/)
    assert.deepEqual(appliedBackgrounds, ['#e6efe4', '#f3ece0'])

    const [d1, d2] = await Promise.all([
      mounted.command('toggle-day-night'),
      mounted.command('toggle-day-night')
    ])
    assert.match(String(d1), /Forest Dusk/)
    assert.match(String(d2), /Warm Parchment/)
    assert.deepEqual(mounted.refusals, [])
  } finally {
    await mounted.deactivate()
  }
})

test('commands throw when appearance.apply fails instead of reporting false success', async () => {
  const host = mockHost({
    storage: { switchingEnabled: true },
    results: {
      'appearance.read': () => ({ revision: revHex(1) }),
      'appearance.apply': () => {
        throw hostError('invalid_params', 'invalid appearance artifact')
      },
      'statusBar.update': () => ({ ok: true })
    }
  })

  const mounted = await mountWorker(worker, { host })
  try {
    await mounted.request('eyecare.getState', { mode: 'light', background: '', foreground: '' })
    await assert.rejects(() => mounted.command('apply-matcha-paper'), /invalid appearance artifact/)
    await assert.rejects(() => mounted.command('cycle-theme'), /invalid appearance artifact/)
    await assert.rejects(() => mounted.command('toggle-day-night'), /invalid appearance artifact/)

    const state = await mounted.request('eyecare.getState')
    assert.equal(state.activeThemeId, null)
    assert.ok(state.lastError && state.lastError.includes('1.4.284'))
  } finally {
    await mounted.deactivate()
  }
})

test('external appearance changes keep the cycle cursor but never authorize a day/night guess', async () => {
  let rev = 1

  const host = mockHost({
    storage: { switchingEnabled: true },
    settings: { statusBarLanguage: 'en', cycleScope: 'all' },
    results: {
      'appearance.read': () => ({ revision: revHex(rev) }),
      'appearance.apply': (params: unknown) => {
        const app = JSON.parse((params as { app: string }).app) as { base: 'light' | 'dark' }
        rev += 1
        return {
          revision: revHex(rev),
          themeId: `plugin:local.eyecare-themes/runtime-${app.base}`,
          mode: app.base,
          delivery: 'published'
        }
      },
      'statusBar.update': { ok: true }
    }
  })

  const mounted = await mountWorker(worker, { host })
  try {
    await mounted.request('eyecare.applyTheme', { themeId: 'slate-calm' })
    const beforeDrift = await mounted.request('eyecare.getState')
    assert.equal(beforeDrift.activeThemeId, 'slate-calm')

    // Simulate user switching theme manually in Orca Settings (host revision advances).
    rev += 10
    const afterDrift = await mounted.request('eyecare.getState')
    assert.equal(afterDrift.activeThemeId, null)
    assert.equal(afterDrift.lastDarkId, 'slate-calm')
    assert.equal(afterDrift.previousThemeId, 'slate-calm')
    await assert.rejects(() => mounted.command('toggle-day-night'), /mode unknown/)
    const confirmed = await mounted.request('eyecare.toggleDayNight', {
      mode: 'light', background: '#ffffff', foreground: '#000000'
    })
    assert.equal(confirmed.activeThemeId, 'slate-calm')
    assert.deepEqual(mounted.refusals, [])
  } finally {
    await mounted.deactivate()
  }
})

test('a conflict cancels every already queued switch but permits a new choice', async () => {
  const selection = { id: 'ink-night', revision: revHex(1), dark: 'ink-night', light: 'ink-folio' }
  let revision = selection.revision
  let cursor: string | undefined
  let editing = false
  const host = mockHost({
    settings: { statusBarLanguage: 'en' },
    storage: { switchingEnabled: true, selection },
    results: {
      'appearance.read': () => {
        const snapshot = { revision }
        if (editing) {
          cursor = '#223344'
          revision = revHex(2)
        }
        return snapshot
      },
      'appearance.apply': ({ expectedRevision }: { expectedRevision: string }) => {
        if (expectedRevision !== revision) throw hostError('conflict', 'appearance changed')
        cursor = undefined
        return { revision: revHex(3), mode: 'light', delivery: 'published',
          themeId: 'plugin:local.eyecare-themes/runtime-light' }
      },
      'statusBar.update': { ok: true }
    }
  })
  const mounted = await mountWorker(worker, { host })
  try {
    editing = true
    const [state, queued, direct, toggle] = await Promise.all([
      mounted.request('eyecare.cycleTheme', {}),
      mounted.request('eyecare.cycleTheme', {}),
      mounted.request('eyecare.applyTheme', { themeId: 'matcha-paper' }),
      mounted.request('eyecare.toggleDayNight', {
        mode: 'dark', background: '#242422', foreground: '#cfcfc6'
      })
    ])
    assert.equal(cursor, '#223344')
    for (const cancelled of [queued, direct, toggle]) {
      assert.equal(cancelled.lastError, state.lastError)
    }
    assert.equal(state.activeThemeId, null)
    assert.equal(state.lastLightId, 'ink-folio')
    assert.equal(state.lastDarkId, 'ink-night')
    assert.match(state.lastError ?? '', /cancelled/)
    editing = false
    const retry = await mounted.request('eyecare.applyTheme', { themeId: 'matcha-paper' })
    assert.equal(retry.activeThemeId, 'matcha-paper')
    assert.equal(retry.lastError, null)
    assert.equal(cursor, undefined)
  } finally {
    await mounted.deactivate()
  }
})

test('switching defaults on without writing colors and an explicit opt-out survives restart', async () => {
  const host = mockHost({
    settings: { statusBarLanguage: 'en' },
    results: {
      'appearance.read': { revision: revHex(1) },
      'appearance.apply': { revision: revHex(2), mode: 'light', delivery: 'published',
        themeId: 'plugin:local.eyecare-themes/runtime-light' },
      'statusBar.update': { ok: true }
    }
  })
  let mounted = await mountWorker(worker, { host })
  try {
    const initial = await mounted.request('eyecare.getState', {
      mode: 'light', background: '#e6efe4', foreground: '#1e3024'
    })
    assert.equal(initial.switchingEnabled, true)
    assert.equal(host.callsOf('appearance.apply').length, 0)
    assert.match(String(await mounted.command('cycle-theme')), /Warm Parchment/)
    await mounted.request('eyecare.setSwitching', { enabled: false })
  } finally {
    await mounted.deactivate()
  }

  mounted = await mountWorker(worker, { host })
  try {
    assert.equal((await mounted.request('eyecare.getState')).switchingEnabled, false)
    await assert.rejects(() => mounted.request('eyecare.applyTheme', { themeId: 'matcha-paper' }))
    await assert.rejects(() => mounted.request('eyecare.cycleTheme', {}))
    await assert.rejects(() => mounted.request('eyecare.toggleDayNight'))
    const enabled = await mounted.request('eyecare.setSwitching', { enabled: true })
    assert.equal(enabled.switchingEnabled, true)
    assert.equal(host.callsOf('appearance.apply').length, 1)
  } finally {
    await mounted.deactivate()
  }
})

test('an invalid stored preference cannot enable writes or override a disabled state', async () => {
  const host = mockHost({
    storage: { switchingEnabled: 'false', overwriteNoticeDismissed: true },
    results: { 'statusBar.update': { ok: true } }
  })
  const mounted = await mountWorker(worker, { host })
  try {
    assert.equal((await mounted.request('eyecare.getState')).switchingEnabled, false)
    await assert.rejects(() => mounted.request('eyecare.applyTheme', { themeId: 'matcha-paper' }))
    assert.equal(host.callsOf('appearance.apply').length, 0)
  } finally {
    await mounted.deactivate()
  }
})

test('an explicit null switching preference is not a first install', async () => {
  const host = mockHost({
    storage: { switchingEnabled: null },
    results: { 'statusBar.update': { ok: true } }
  })
  const mounted = await mountWorker(worker, { host })
  try {
    assert.equal((await mounted.request('eyecare.getState')).switchingEnabled, false)
  } finally {
    await mounted.deactivate()
  }
})

test('a legacy opt-out survives losing storage and a partial re-enable write', async () => {
  const host = mockHost({
    storage: { switchingEnabled: false },
    results: { 'statusBar.update': { ok: true } }
  })
  const original = await mountWorker(worker, { host })
  await original.deactivate()

  const restored = mockHost({
    settings: { switchingEnabled: host.data().settings.switchingEnabled as boolean },
    results: {
      'storage.set': () => { throw new Error('storage unavailable') },
      'statusBar.update': { ok: true }
    }
  })
  const mounted = await mountWorker(worker, { host: restored })
  try {
    assert.equal((await mounted.request('eyecare.getState')).switchingEnabled, false)
    const result = await mounted.request('eyecare.setSwitching', { enabled: true })
    assert.equal(result.switchingEnabled, false)
    assert.ok(result.lastError)
    assert.equal(restored.data().settings.switchingEnabled, false)
  } finally {
    await mounted.deactivate()
  }
})

test('after restart, only a confirmed mode can drive day/night switching', async () => {
  const host = mockHost({
    storage: {
      switchingEnabled: true,
      selection: { id: 'tide-porcelain', revision: revHex(1), light: 'tide-porcelain', dark: 'rosewood-nocturne' }
    },
    results: {
      'appearance.read': { revision: revHex(2) },
      'appearance.apply': { revision: revHex(3), mode: 'dark', delivery: 'published',
        themeId: 'plugin:local.eyecare-themes/runtime-dark' },
      'statusBar.update': { ok: true }
    }
  })
  const mounted = await mountWorker(worker, { host })
  try {
    const state = await mounted.request('eyecare.getState')
    assert.equal(state.activeThemeId, null)
    assert.equal(state.previousThemeId, 'tide-porcelain')
    const uncertain = await mounted.request('eyecare.toggleDayNight')
    assert.equal(uncertain.activeThemeId, null)
    assert.ok(uncertain.lastError)
    const confirmed = await mounted.request('eyecare.toggleDayNight', {
      mode: 'light', background: '#e1edef', foreground: '#203742'
    })
    assert.equal(confirmed.activeThemeId, 'rosewood-nocturne')
  } finally {
    await mounted.deactivate()
  }
})

test('manual selections survive a worker restart and a day/night round trip', async () => {
  let rev = 1
  const host = mockHost({
    storage: { switchingEnabled: true },
    results: {
      'appearance.read': () => ({ revision: revHex(rev) }),
      'appearance.apply': ({ app }: { app: string }) => {
        const mode = JSON.parse(app).base
        return { revision: revHex(++rev), mode, delivery: 'published',
          themeId: `plugin:local.eyecare-themes/runtime-${mode}` }
      },
      'statusBar.update': { ok: true }
    }
  })
  let mounted = await mountWorker(worker, { host })
  try {
    const day = await mounted.request('eyecare.getState', {
      mode: 'light', background: '#ddddd7', foreground: '#242423'
    })
    assert.equal(day.lastLightId, 'ink-folio')
    // Following the OS can change the rendered mode with no saved settings change.
    const night = await mounted.request('eyecare.getState', {
      mode: 'dark', background: '#242422', foreground: '#cfcfc6'
    })
    assert.equal(night.lastDarkId, 'ink-night')
  } finally {
    await mounted.deactivate()
  }
  mounted = await mountWorker(worker, { host })
  try {
    assert.equal((await mounted.request('eyecare.getState')).activeThemeId, 'ink-night')
    assert.equal((await mounted.request('eyecare.toggleDayNight')).activeThemeId, 'ink-folio')
    const oldFrame = { mode: 'dark', background: '#242422', foreground: '#cfcfc6' } as const
    assert.equal((await mounted.request('eyecare.getState', oldFrame)).activeThemeId, 'ink-folio')
    assert.equal((await mounted.request('eyecare.toggleDayNight')).activeThemeId, 'ink-night')
    rev++
    await mounted.request('eyecare.getState', oldFrame)
    const repainted = await mounted.request('eyecare.getState', {
      mode: 'light', background: '#ddddd7', foreground: '#242423'
    })
    assert.equal(repainted.activeThemeId, 'ink-folio')
    const custom = await mounted.request('eyecare.getState', {
      mode: 'light', background: '#ffffff', foreground: '#000000'
    })
    assert.equal(custom.activeThemeId, null)
  } finally {
    await mounted.deactivate()
  }
})

test('failed reads leave the gallery available and never switch from stale history', async () => {
  let offline = false
  const host = mockHost({
    storage: { switchingEnabled: true },
    results: {
      'appearance.read': () => {
        if (offline) throw new Error('appearance offline')
        return { revision: revHex(1) }
      },
      'statusBar.update': { ok: true }
    }
  })
  const mounted = await mountWorker(worker, { host })
  try {
    const panel = { mode: 'dark', background: '#242422', foreground: '#cfcfc6' } as const
    await mounted.request('eyecare.getState', panel)
    offline = true
    const state = await mounted.request('eyecare.getState', panel)
    assert.equal(state.lastDarkId, 'ink-night')
    await assert.rejects(() => mounted.command('cycle-theme'), /appearance offline/)
    const failed = await mounted.request('eyecare.toggleDayNight', panel)
    assert.match(failed.lastError ?? '', /appearance offline/)
    offline = false
    const enabled = await mounted.request('eyecare.setSwitching', { enabled: true })
    assert.equal(enabled.lastError, null)
    assert.equal(enabled.activeThemeId, 'ink-night')
  } finally {
    await mounted.deactivate()
  }
})

test('a manually opened gallery answers the visibility probe without collapsing the sidebar', async () => {
  const host = mockHost({
    results: {
      'commands.run': { ok: true },
      'statusBar.update': { ok: true }
    }
  })
  const mounted = await mountWorker(worker, { host })
  try {
    assert.equal(await mounted.request('eyecare.galleryReady', { started: Date.now() }, { panel: 'other' }), 0)
    const instance = await mounted.request('eyecare.galleryReady', { started: Date.now() }, { panel: 'gallery' })
    assert.equal(instance, 1)

    const openPromise = mounted.command('open-gallery')
    const probePost = mounted.posts.find((p) => p.event === 'eyecare.probeGallery')
    assert.ok(probePost && typeof probePost.payload === 'number')

    await mounted.request(
      'eyecare.galleryVisible',
      { instance, probe: probePost.payload },
      { panel: 'gallery' }
    )
    const result = await openPromise
    assert.equal(result, undefined)
    assert.equal(host.callsOf('commands.run').length, 0)
    assert.deepEqual(mounted.refusals, [])
  } finally {
    await mounted.deactivate()
  }
})

test('gallery ownership survives a failed hide but ends on success or a new navigation', async () => {
  const gallery = new GallerySession()
  let started = 0
  await gallery.open(async (begin) => {
    begin()
    started = Date.now()
  })
  const page = gallery.ready(started)
  await assert.rejects(() => gallery.hideIfOwned(page, async () => { throw new Error('busy') }), /busy/)
  await gallery.open(async (begin) => begin())
  let hidden = false
  await gallery.hideIfOwned(page, async () => { hidden = true })
  assert.equal(hidden, true)
  const unexpected = async () => { throw new Error('unexpected sidebar toggle') }
  await gallery.hideIfOwned(page, unexpected)
  const manual = gallery.ready(Date.now() + 1)
  await gallery.hideIfOwned(manual, unexpected)
  await gallery.open(async (begin) => {
    begin()
    gallery.ready(Date.now())
  })
  const previous = gallery.current
  const next = gallery.ready(Date.now())
  await gallery.hideIfOwned(previous, unexpected)
  await gallery.hideIfOwned(next, unexpected)
})

test('the first delayed desktop navigation belongs to the confirmed open only once', async () => {
  let now = 1000
  const gallery = new GallerySession(() => now)
  await gallery.open(async (begin) => {
    begin()
    now = 1100
  })

  now = 3000
  const page = gallery.ready(1121)
  let closed = false
  await gallery.hideIfOwned(page, async () => { closed = true })
  assert.equal(closed, true)

  const unexpected = async () => { throw new Error('manual gallery claimed') }
  await gallery.open(async (begin) => begin())
  now = 3010
  const first = gallery.ready(3001)
  const remount = gallery.ready(3002)
  await gallery.hideIfOwned(first, unexpected)
  await gallery.hideIfOwned(remount, unexpected)
})

test('an expired, unrelated or failed open cannot claim a manual gallery', async () => {
  let now = 1000
  const gallery = new GallerySession(() => now)
  const unexpected = async () => { throw new Error('unconfirmed gallery claimed') }
  await gallery.open(async (begin) => begin())
  now = 2100
  await gallery.hideIfOwned(gallery.ready(now), unexpected)
  await gallery.open(async (begin) => begin())
  await gallery.hideIfOwned(gallery.ready(2000), unexpected)
  await assert.rejects(() => gallery.open(async (begin) => {
    begin()
    gallery.ready(now)
    throw new Error('interrupted')
  }), /interrupted/)
  await gallery.hideIfOwned(gallery.current, unexpected)
  await gallery.hideIfOwned(gallery.ready(now), unexpected)
})

test('gallery ownership tolerates small cross-process clock skew but rejects missing or stale timestamps', async () => {
  let now = 5000
  const gallery = new GallerySession(() => now)

  await gallery.open(async (begin) => {
    begin()
    now = 5050
  })
  // Webview timeOrigin 20ms earlier than worker Date.now() still matches.
  const skewed = gallery.ready(4980)
  let closed = false
  await gallery.hideIfOwned(skewed, async () => { closed = true })
  assert.equal(closed, true)

  const unexpected = async () => { throw new Error('unexpected hide') }
  await gallery.open(async (begin) => begin())
  await gallery.hideIfOwned(gallery.ready(undefined), unexpected)

  await gallery.open(async (begin) => begin())
  await gallery.hideIfOwned(gallery.ready(Number.NaN), unexpected)

  await gallery.open(async (begin) => begin())
  await gallery.hideIfOwned(gallery.ready(now - 200), unexpected)
})

test('status bar cycle advances through all themes without an open gallery even when host revision drifts after apply', async () => {
  let rev = 1
  const host = mockHost({
    storage: { switchingEnabled: true },
    settings: { statusBarLanguage: 'en', cycleScope: 'all' },
    results: {
      'appearance.read': () => ({ revision: revHex(rev) }),
      'appearance.apply': (params: unknown) => {
        const app = JSON.parse((params as { app: string }).app) as { base: 'light' | 'dark' }
        const appliedRev = ++rev
        // Simulate Orca's renderer palette refresh advancing the host revision right after apply.
        rev += 1
        return {
          revision: revHex(appliedRev),
          themeId: `plugin:local.eyecare-themes/runtime-${app.base}`,
          mode: app.base,
          delivery: 'published'
        }
      },
      'statusBar.update': { ok: true }
    }
  })

  const mounted = await mountWorker(worker, { host })
  try {
    const visited: string[] = []
    for (let i = 0; i < EYECARE_THEMES.length; i += 1) {
      visited.push(String(await mounted.command('cycle-theme')))
    }
    assert.deepEqual(
      visited,
      EYECARE_THEMES.map((theme) => `EyeCare: ${theme.nameEn} (${theme.nameZh})`)
    )

    await assert.rejects(() => mounted.command('toggle-day-night'), /mode unknown/)
    assert.match(String(await mounted.command('cycle-theme')), /Matcha Paper/)
    assert.deepEqual(mounted.refusals, [])
  } finally {
    await mounted.deactivate()
  }
})
