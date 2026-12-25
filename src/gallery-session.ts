// Orca confirms the sidebar route before it creates the desktop guest.
const NAVIGATION_GRACE_MS = 750
// Tolerate small cross-process drift between worker Date.now() and webview performance.timeOrigin.
const CLOCK_SKEW_MS = 50

export class GallerySession {
  private instance = 0
  private owner: number | null = null
  private opening: { start: number; deadline?: number } | null = null
  private readonly now: () => number

  constructor(now = Date.now) {
    this.now = now
  }

  get current(): number {
    return this.instance
  }

  get remainingMountMs(): number {
    const deadline = this.opening?.deadline
    return deadline === undefined ? 0 : Math.max(0, deadline - this.now())
  }

  ready(started?: number): number {
    this.instance++
    const opening = this.opening
    this.opening = null
    // Bound the start of the first navigation, not the arrival of the page's IPC.
    this.owner =
      opening &&
      typeof started === 'number' &&
      Number.isFinite(started) &&
      started >= opening.start - CLOCK_SKEW_MS &&
      started <= (opening.deadline ?? this.now()) + CLOCK_SKEW_MS
        ? this.instance
        : null
    return this.instance
  }

  async open(show: (beforeOpen: () => void) => Promise<void>): Promise<void> {
    const previous = this.instance
    try {
      await show(() => { this.opening = { start: this.now() } })
      if (this.opening) this.opening.deadline = this.now() + NAVIGATION_GRACE_MS
    } catch (error) {
      this.opening = null
      if (previous !== this.instance) this.owner = null
      throw error
    }
  }

  async hideIfOwned(visible: number, hide: () => Promise<unknown>): Promise<void> {
    if (visible !== this.instance) return
    // A no-op reopen of the same visible page must not claim a later manual navigation.
    this.opening = null
    if (visible !== this.owner) return
    await hide()
    if (visible === this.owner) this.owner = null
  }
}
