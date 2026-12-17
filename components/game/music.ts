/**
 * Gobiel Island background music, generated live with the Web Audio API.
 * A cheerful C-major marimba / chiptune loop (I–vi–IV–V), no audio files, no licensing.
 * Layers crossfade by area; stingers are in key; the bus ducks for the reward fanfare.
 */

export type Area = "calm" | "career" | "workshop" | "arcade" | "warm"
type Layer = "pad" | "bass" | "marimba" | "arp" | "chip" | "drums" | "bells"
const LAYERS: Layer[] = ["pad", "bass", "marimba", "arp", "chip", "drums", "bells"]

const MIX: Record<Area, Record<Layer, number>> = {
  calm: { pad: 0.55, bass: 0.45, marimba: 0.6, arp: 0, chip: 0, drums: 0, bells: 0.25 },
  career: { pad: 0.2, bass: 0.8, marimba: 0.8, arp: 0.45, chip: 0, drums: 0.7, bells: 0 },
  workshop: { pad: 0.15, bass: 0.7, marimba: 0.35, arp: 0.65, chip: 0.25, drums: 0.55, bells: 0 },
  arcade: { pad: 0, bass: 0.8, marimba: 0.25, arp: 0.45, chip: 0.75, drums: 0.8, bells: 0 },
  warm: { pad: 0.75, bass: 0.5, marimba: 0.5, arp: 0, chip: 0, drums: 0.12, bells: 0.6 },
}

// I – vi – IV – V in C, as MIDI triads
const CHORDS = [
  [48, 52, 55],
  [45, 48, 52],
  [41, 45, 48],
  [43, 47, 50],
]
// 4 bars × 8 eighth notes, -1 = rest (C major pentatonic + chord tones)
const MELODY = [
  72, -1, 67, 69, 72, -1, 76, -1,
  69, -1, 64, 67, 69, -1, 72, -1,
  69, 72, -1, 69, 67, -1, 65, -1,
  62, 64, 67, -1, 74, -1, 71, -1,
]
const CHIP = [
  76, 79, 84, 79, 76, -1, 72, 74,
  76, -1, 72, 69, 72, -1, 76, -1,
  77, -1, 81, 77, 72, -1, 69, 72,
  74, 79, 83, -1, 79, -1, 74, 71,
]
const BASE_BPM = 104
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

export class Music {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private duckGain: GainNode | null = null
  private fxBus: GainNode | null = null
  private layer = {} as Record<Layer, GainNode>
  private target = { ...MIX.calm }
  private noise: AudioBuffer | null = null
  private timer: number | undefined
  private step = 0
  private nextTime = 0
  private rate = 1
  private area: Area = "calm"
  private lite: boolean
  on = false
  volume = 0.3

  constructor(lite: boolean) {
    this.lite = lite
  }

  get state() {
    return this.ctx?.state ?? "none"
  }

  /** Call from a user gesture. Creates/resumes the context and fades in. */
  async start() {
    this.on = true
    if (!this.ctx) this.build()
    const ctx = this.ctx!
    if (ctx.state !== "running") await ctx.resume().catch(() => undefined)
    if (ctx.state !== "running") return false
    const t = ctx.currentTime
    this.master!.gain.cancelScheduledValues(t)
    this.master!.gain.setValueAtTime(this.master!.gain.value, t)
    this.master!.gain.linearRampToValueAtTime(this.volume, t + 3)
    if (this.timer === undefined) {
      this.nextTime = ctx.currentTime + 0.1
      this.timer = window.setInterval(() => this.schedule(), 50)
    }
    return true
  }

  /** Fade out and stop scheduling. */
  stop() {
    this.on = false
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const t = ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setValueAtTime(this.master.gain.value, t)
    this.master.gain.linearRampToValueAtTime(0, t + 0.6)
    window.clearInterval(this.timer)
    this.timer = undefined
    window.setTimeout(() => {
      if (!this.on) ctx.suspend().catch(() => undefined)
    }, 700)
  }

  /** Tab hidden → suspend; visible again → resume if the player wants music. */
  setHidden(hidden: boolean) {
    if (!this.ctx) return
    if (hidden) this.ctx.suspend().catch(() => undefined)
    else if (this.on) this.ctx.resume().catch(() => undefined)
  }

  setArea(a: Area) {
    if (a === this.area) return
    this.area = a
    this.target = { ...MIX[a] }
    if (!this.ctx) return
    const t = this.ctx.currentTime
    for (const l of LAYERS) this.layer[l].gain.setTargetAtTime(this.target[l], t, 0.7)
  }

  /** A touch faster while the player runs. */
  setRunning(run: boolean) {
    this.rate = run ? 1.08 : 1
  }

  /** Lower the music for a moment (reward fanfare). */
  duck(seconds: number) {
    if (!this.ctx || !this.duckGain) return
    const g = this.duckGain.gain, t = this.ctx.currentTime
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    g.linearRampToValueAtTime(0.2, t + 0.25)
    g.setValueAtTime(0.2, t + seconds)
    g.linearRampToValueAtTime(1, t + seconds + 1.2)
  }

  /** Little in-key flourishes. Played on their own bus so ducking doesn't swallow them. */
  stinger(kind: "gem" | "visit" | "quest") {
    if (!this.on || !this.ctx || this.ctx.state !== "running") return
    const t = this.ctx.currentTime + 0.02
    const notes = kind === "gem" ? [76, 79, 84] : kind === "visit" ? [67, 72, 76] : [72, 76, 79, 84, 88]
    const gap = kind === "quest" ? 0.11 : 0.08
    notes.forEach((n, i) => this.bell(this.fxBus!, n, t + i * gap, kind === "quest" ? 0.9 : 0.6, 0.22))
  }

  dispose() {
    window.clearInterval(this.timer)
    this.timer = undefined
    this.ctx?.close().catch(() => undefined)
    this.ctx = null
  }

  // ── internals ────────────────────────────────────────────────
  private build() {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx({ latencyHint: "playback" })
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.duckGain = ctx.createGain()
    // soften the top end so the squares stay friendly
    const tone = ctx.createBiquadFilter()
    tone.type = "lowpass"
    tone.frequency.value = 5200
    this.duckGain.connect(tone).connect(this.master).connect(ctx.destination)
    this.fxBus = ctx.createGain()
    this.fxBus.gain.value = 0.9
    this.fxBus.connect(this.master)
    for (const l of LAYERS) {
      const g = ctx.createGain()
      g.gain.value = this.target[l]
      g.connect(this.duckGain)
      this.layer[l] = g
    }
    const len = Math.floor(ctx.sampleRate * 0.3)
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  }

  private schedule() {
    const ctx = this.ctx
    if (!ctx || ctx.state !== "running") return
    // if the tab was throttled, don't try to catch up a pile of notes
    if (this.nextTime < ctx.currentTime - 0.2) this.nextTime = ctx.currentTime + 0.05
    while (this.nextTime < ctx.currentTime + 0.25) {
      this.playStep(this.step, this.nextTime)
      const eighth = 60 / (BASE_BPM * this.rate) / 2
      this.nextTime += eighth
      this.step = (this.step + 1) % 32
    }
  }

  private live(l: Layer) {
    return this.target[l] > 0.02 || this.layer[l].gain.value > 0.02
  }

  private playStep(s: number, t: number) {
    const bar = Math.floor(s / 8), b = s % 8
    const chord = CHORDS[bar]
    const eighth = 60 / (BASE_BPM * this.rate) / 2
    const L = this.layer
    if (b === 0 && this.live("pad")) chord.forEach((n, i) => (!this.lite || i < 2) && this.pad(L.pad, n + 12, t, eighth * 8))
    if (this.live("bass") && (b === 0 || b === 3 || b === 4 || b === 6)) {
      const n = chord[0] - 12 + (b === 4 ? 7 : b === 6 ? 12 : 0)
      this.voice(L.bass, "triangle", n, t, eighth * 1.6, 0.32)
    }
    if (this.live("marimba") && MELODY[s] > 0 && (this.area !== "calm" || b % 2 === 0 || b === 3)) this.marimba(L.marimba, MELODY[s], t)
    if (this.live("arp")) this.voice(L.arp, "square", chord[b % 3] + 24, t, eighth * 0.5, 0.045, 2400)
    if (this.live("chip") && CHIP[s] > 0) this.voice(L.chip, "square", CHIP[s], t, eighth * 0.85, 0.06, 3200)
    if (this.live("bells") && (b === 0 || b === 4)) this.bell(L.bells, chord[2] + 24, t, 1.6, 0.08)
    if (this.live("drums")) {
      if (b === 0 || b === 4 || (this.area === "arcade" && b === 7)) this.kick(L.drums, t)
      if (b === 2 || b === 6) this.hit(L.drums, t, 1800, 0.18, 0.12)
      if (!this.lite || b % 2 === 1) this.hit(L.drums, t, 8000, b % 2 ? 0.07 : 0.04, 0.03)
    }
  }

  private env(g: GainNode, t: number, peak: number, attack: number, dur: number) {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  }

  private voice(out: AudioNode, type: OscillatorType, midi: number, t: number, dur: number, vol: number, cutoff?: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = mtof(midi)
    this.env(g, t, vol, 0.008, dur)
    if (cutoff) {
      const f = ctx.createBiquadFilter()
      f.type = "lowpass"
      f.frequency.value = cutoff
      o.connect(f).connect(g)
    } else o.connect(g)
    g.connect(out)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  /** Sine with a quick, bright overtone: reads as a toy marimba. */
  private marimba(out: AudioNode, midi: number, t: number) {
    this.voice(out, "sine", midi, t, 0.5, 0.16)
    if (!this.lite) this.voice(out, "sine", midi + 24, t, 0.07, 0.035)
  }

  private bell(out: AudioNode, midi: number, t: number, dur: number, vol: number) {
    this.voice(out, "sine", midi, t, dur, vol)
    this.voice(out, "triangle", midi + 12, t, dur * 0.4, vol * 0.3)
  }

  private pad(out: AudioNode, midi: number, t: number, dur: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = "triangle"
    o.frequency.value = mtof(midi)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.05, t + dur * 0.35)
    g.gain.linearRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  private kick(out: AudioNode, t: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.setValueAtTime(140, t)
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12)
    this.env(g, t, 0.35, 0.004, 0.16)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + 0.2)
  }

  private hit(out: AudioNode, t: number, freq: number, vol: number, dur: number) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = ctx.createBiquadFilter()
    f.type = freq > 4000 ? "highpass" : "bandpass"
    f.frequency.value = freq
    const g = ctx.createGain()
    this.env(g, t, vol, 0.002, dur)
    src.connect(f).connect(g).connect(out)
    src.start(t)
    src.stop(t + dur + 0.02)
  }
}

/** Which musical area a spot on the island belongs to. */
export function areaAt(x: number, z: number): Area {
  if (x > 3.5 && z > 0 && z < 6) return "career"
  if (Math.hypot(x - 11, z + 7) < 6.5) return "workshop"
  if (x < -6.5 && z < 3.5 && z > -10) return "arcade"
  if (Math.hypot(x + 6, z - 12) < 5.5 || Math.hypot(x + 12.5, z - 6.8) < 4) return "warm"
  return "calm"
}
