export class GallerySession {
  private instance = 0
  private owner: number | null = null
  private opening: { start: number; end?: number } | null = null

  get current(): number {
    return this.instance
  }

  ready(started: number): number {
    this.instance++
    // A delayed handshake can still identify a navigation that started during the CLI call.
    const opening = this.opening
    this.owner = opening && started >= opening.start && started <= (opening.end ?? Date.now())
      ? this.instance : null
    this.opening = null
    return this.instance
  }

  async open(show: (beforeOpen: () => void) => Promise<void>): Promise<void> {
    const previous = this.instance
    try {
      await show(() => { this.opening = { start: Date.now() } })
      if (this.opening) this.opening.end = Date.now()
    } catch (error) {
      this.opening = null
      if (previous !== this.instance) this.owner = null
      throw error
    }
  }

  async hideIfOwned(visible: number, hide: () => Promise<unknown>): Promise<void> {
    if (visible !== this.owner) return
    await hide()
    if (visible === this.owner) this.owner = null
  }
}
