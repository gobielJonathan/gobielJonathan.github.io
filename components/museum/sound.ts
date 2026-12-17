/** Procedural, asset-free ambient room tone. Off by default; only starts from a user gesture. */
export class Ambience {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private stopTimer: number | undefined

  private build() {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)

    // warm pad: an open fifth plus a soft third, slowly breathing through a lowpass
    const filter = ctx.createBiquadFilter()
    filter.type = "lowpass"
    filter.frequency.value = 700
    filter.Q.value = 0.7
    filter.connect(master)
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.frequency.value = 0.06
    lfoGain.gain.value = 260
    lfo.connect(lfoGain).connect(filter.frequency)
    lfo.start()
    ;[110, 164.81, 220, 277.18].forEach((f, i) => {
      const o = ctx.createOscillator()
      o.type = i % 2 ? "triangle" : "sine"
      o.frequency.value = f
      o.detune.value = (i - 1.5) * 4
      const g = ctx.createGain()
      g.gain.value = i === 3 ? 0.025 : 0.05
      o.connect(g).connect(filter)
      o.start()
    })

    // room tone: filtered brown noise
    const len = ctx.sampleRate * 3
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      data[i] = last * 3.2
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    noise.loop = true
    const nf = ctx.createBiquadFilter()
    nf.type = "lowpass"
    nf.frequency.value = 420
    const ng = ctx.createGain()
    ng.gain.value = 0.05
    noise.connect(nf).connect(ng).connect(master)
    noise.start()

    this.ctx = ctx
    this.master = master
  }

  async start() {
    if (!this.ctx) this.build()
    window.clearTimeout(this.stopTimer)
    await this.ctx!.resume()
    this.master!.gain.setTargetAtTime(0.55, this.ctx!.currentTime, 1.2)
  }

  stop() {
    if (!this.ctx || !this.master) return
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35)
    this.stopTimer = window.setTimeout(() => this.ctx?.suspend(), 1600)
  }

  /** A soft glass "ting" for exhibit clicks. */
  chime(freq = 880) {
    if (!this.ctx || !this.master || this.ctx.state !== "running") return
    const t = this.ctx.currentTime
    ;[1, 2.01, 3.02].forEach((m, i) => {
      const o = this.ctx!.createOscillator()
      const g = this.ctx!.createGain()
      o.type = "sine"
      o.frequency.value = freq * m
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.09 / (i + 1), t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4 / (i + 1))
      o.connect(g).connect(this.master!)
      o.start(t)
      o.stop(t + 1.5)
    })
  }

  dispose() {
    this.ctx?.close()
    this.ctx = null
    this.master = null
  }
}
