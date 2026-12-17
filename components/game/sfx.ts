/** Tiny synthesized sound effects. Off until the player turns them on. */
export class Sfx {
  private ctx: AudioContext | null = null
  on = false
  private ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctx()
    }
    return this.ctx
  }
  async enable(on: boolean) {
    this.on = on
    if (on) await this.ensure().resume()
    else this.ctx?.suspend()
  }
  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0) {
    if (!this.on || !this.ctx) return
    const t = this.ctx.currentTime
    const o = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.ctx.destination)
    o.start(t)
    o.stop(t + dur)
  }
  step() { this.tone(140 + Math.random() * 40, 0.06, "triangle", 0.05) }
  jump() { this.tone(320, 0.18, "square", 0.05, 2.2) }
  pickup() { this.tone(660, 0.1, "square", 0.06); setTimeout(() => this.tone(990, 0.16, "square", 0.06), 80) }
  visit() { [587, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, "triangle", 0.07), i * 90)) }
  open() { this.tone(520, 0.12, "triangle", 0.08, 1.5) }
  quack() { this.tone(420, 0.22, "sawtooth", 0.07, 0.55) }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.2, "square", 0.06), i * 110)) }
  dispose() { this.ctx?.close(); this.ctx = null }
}
