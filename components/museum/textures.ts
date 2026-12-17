import * as THREE from "three"

type Fonts = { display: string; body: string; mono: string }
let cachedFonts: Fonts | null = null
export function fonts(): Fonts {
  if (cachedFonts) return cachedFonts
  const cs = getComputedStyle(document.documentElement)
  const f = (name: string, fallback: string) => {
    const v = cs.getPropertyValue(name).trim()
    return v ? v + ", " + fallback : fallback
  }
  cachedFonts = {
    display: f("--font-display", "Georgia, serif"),
    body: f("--font-body", "system-ui, sans-serif"),
    mono: f("--font-mono", "ui-monospace, monospace"),
  }
  return cachedFonts
}

function finish(canvas: HTMLCanvasElement, anisotropy = 8) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = anisotropy
  t.needsUpdate = true
  return t
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ""
  for (const w of words) {
    const test = line ? line + " " + w : w
    if (g.measureText(test).width > maxW && line) {
      lines.push(line)
      line = w
    } else line = test
  }
  if (line) lines.push(line)
  return lines
}

function setSpacing(g: CanvasRenderingContext2D, px: number) {
  ;(g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = px + "px"
}

export type CardOpts = {
  aspect: number // width / height
  kicker?: string
  title: string
  subtitle?: string
  period?: string
  lines?: string[]
  bullets?: boolean
  tags?: string[]
  accent: string
  dark?: boolean
  highlight?: boolean
}

/** A museum wall label / exhibit card drawn on a canvas. */
export function cardTexture(o: CardOpts): THREE.CanvasTexture {
  const F = fonts()
  const W = 1024
  const H = Math.round(W / o.aspect)
  const c = document.createElement("canvas")
  c.width = W
  c.height = H
  const g = c.getContext("2d")!
  const bg = o.dark ? "#121621" : "#f4efe4"
  const fg = o.dark ? "#f4efe4" : "#17171d"
  const muted = o.dark ? "#aeb4c4" : "#4b4b57"
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  // paper grain
  for (let i = 0; i < 900; i++) {
    g.fillStyle = o.dark ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.025)"
    g.fillRect(Math.random() * W, Math.random() * H, 2, 2)
  }
  const pad = Math.round(W * 0.07)
  g.fillStyle = o.accent
  g.fillRect(pad, pad, 70, 8)
  if (o.highlight) {
    g.strokeStyle = o.accent
    g.lineWidth = 10
    g.strokeRect(14, 14, W - 28, H - 28)
  }
  let y = pad + 34
  const maxW = W - pad * 2
  if (o.kicker) {
    g.font = "500 26px " + F.mono
    setSpacing(g, 3)
    g.fillStyle = o.accent
    g.textBaseline = "top"
    g.fillText(o.kicker.toUpperCase(), pad, y)
    setSpacing(g, 0)
    y += 50
  }
  g.textBaseline = "top"
  const titleSize = o.title.length > 40 ? 54 : o.title.length > 22 ? 64 : 84
  g.font = "700 " + titleSize + "px " + F.display
  g.fillStyle = fg
  for (const l of wrap(g, o.title, maxW).slice(0, 3)) {
    g.fillText(l, pad, y)
    y += titleSize * 1.08
  }
  y += 8
  if (o.subtitle) {
    g.font = "600 30px " + F.body
    g.fillStyle = muted
    for (const l of wrap(g, o.subtitle, maxW).slice(0, 2)) {
      g.fillText(l, pad, y)
      y += 40
    }
  }
  if (o.period) {
    g.font = "500 26px " + F.mono
    g.fillStyle = o.accent
    g.fillText(o.period, pad, y + 4)
    y += 44
  }
  y += 14
  const tagH = o.tags?.length ? 70 : 0
  const bottom = H - pad - tagH
  if (o.lines?.length) {
    g.font = "400 29px " + F.body
    g.fillStyle = fg
    const lh = 41
    outer: for (const raw of o.lines) {
      const indent = o.bullets ? 34 : 0
      const ls = wrap(g, raw, maxW - indent)
      for (let i = 0; i < ls.length; i++) {
        if (y + lh > bottom) {
          g.fillText("…", pad + indent, y - 6)
          break outer
        }
        if (o.bullets && i === 0) {
          g.fillStyle = o.accent
          g.fillText("—", pad, y)
          g.fillStyle = fg
        }
        g.fillText(ls[i], pad + indent, y)
        y += lh
      }
      y += 10
    }
  }
  if (o.tags?.length) {
    g.font = "500 22px " + F.mono
    let x = pad
    const ty = H - pad - 44
    for (const t of o.tags) {
      const w = g.measureText(t).width + 30
      if (x + w > W - pad) break
      g.strokeStyle = o.accent
      g.lineWidth = 2
      g.beginPath()
      g.roundRect(x, ty, w, 44, 22)
      g.stroke()
      g.fillStyle = muted
      g.fillText(t, x + 15, ty + 11)
      x += w + 12
    }
  }
  return finish(c)
}

/** Big carved-looking sign text (facade, hall lintels). */
export function signTexture(lines: { text: string; size: number; font?: "display" | "mono" | "body"; color?: string; spacing?: number }[], w = 2048, h = 512, bg = "rgba(0,0,0,0)") {
  const F = fonts()
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const g = c.getContext("2d")!
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  const total = lines.reduce((a, l) => a + l.size * 1.25, 0)
  let y = (h - total) / 2
  g.textAlign = "center"
  g.textBaseline = "top"
  for (const l of lines) {
    g.font = (l.font === "mono" ? "500 " : "700 ") + l.size + "px " + F[l.font ?? "display"]
    setSpacing(g, l.spacing ?? 0)
    g.fillStyle = l.color ?? "#e9cf96"
    g.shadowColor = "rgba(0,0,0,0.45)"
    g.shadowBlur = 8
    g.fillText(l.text, w / 2, y)
    y += l.size * 1.25
  }
  return finish(c)
}

/** A floating text label for sprites; returns the texture and its aspect ratio. */
export function labelTexture(text: string, color = "#f4efe4", size = 64) {
  const F = fonts()
  const c = document.createElement("canvas")
  const g = c.getContext("2d")!
  g.font = "600 " + size + "px " + F.body
  const w = Math.ceil(g.measureText(text).width + size * 1.2)
  const h = Math.ceil(size * 1.7)
  c.width = w
  c.height = h
  g.font = "600 " + size + "px " + F.body
  g.fillStyle = "rgba(10,12,20,0.72)"
  g.beginPath()
  g.roundRect(0, 0, w, h, h / 2)
  g.fill()
  g.fillStyle = color
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText(text, w / 2, h / 2 + 2)
  return { texture: finish(c, 4), aspect: w / h }
}

let glow: THREE.CanvasTexture | null = null
/** Soft radial glow, shared. */
export function glowTexture() {
  if (glow) return glow
  const c = document.createElement("canvas")
  c.width = c.height = 128
  const g = c.getContext("2d")!
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  gr.addColorStop(0, "rgba(255,255,255,1)")
  gr.addColorStop(0.35, "rgba(255,255,255,0.45)")
  gr.addColorStop(1, "rgba(255,255,255,0)")
  g.fillStyle = gr
  g.fillRect(0, 0, 128, 128)
  glow = new THREE.CanvasTexture(c)
  return glow
}

let beam: THREE.CanvasTexture | null = null
/** Vertical gradient for light-beam cones: bright at the top (v=1), fading down. */
export function beamTexture() {
  if (beam) return beam
  const c = document.createElement("canvas")
  c.width = 4
  c.height = 256
  const g = c.getContext("2d")!
  const gr = g.createLinearGradient(0, 0, 0, 256)
  gr.addColorStop(0, "rgba(255,255,255,0.9)")
  gr.addColorStop(0.5, "rgba(255,255,255,0.25)")
  gr.addColorStop(1, "rgba(255,255,255,0)")
  g.fillStyle = gr
  g.fillRect(0, 0, 4, 256)
  beam = new THREE.CanvasTexture(c)
  return beam
}
