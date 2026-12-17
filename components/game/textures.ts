import * as THREE from "three"

let family = "system-ui, sans-serif"
export function setFontFamily(f: string) {
  family = f + ", system-ui, sans-serif"
}

function finish(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Chunky painted sign text: a coloured board with ink text. */
export function signTexture(lines: { text: string; size: number; color?: string }[], w: number, h: number, bg: string, border = "#2b2d42") {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const g = c.getContext("2d")!
  g.fillStyle = border
  g.fillRect(0, 0, w, h)
  g.fillStyle = bg
  const b = Math.round(h * 0.06)
  g.beginPath()
  g.roundRect(b, b, w - b * 2, h - b * 2, b * 1.5)
  g.fill()
  const total = lines.reduce((a, l) => a + l.size * 1.15, 0)
  let y = (h - total) / 2 + lines[0].size * 0.08
  g.textAlign = "center"
  g.textBaseline = "top"
  for (const l of lines) {
    g.font = "700 " + l.size + "px " + family
    g.fillStyle = l.color ?? border
    let text = l.text
    while (g.measureText(text).width > w - b * 4 && text.length > 3) text = text.slice(0, -2) + "…"
    g.fillText(text, w / 2, y)
    y += l.size * 1.15
  }
  return finish(c)
}

/** A speech bubble with a little tail, wrapped to two lines. */
export function bubbleTexture(text: string) {
  const w = 680, h = 210
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const g = c.getContext("2d")!
  g.font = "600 40px " + family
  const words = text.split(" ")
  const lines: string[] = []
  let cur = ""
  for (const wd of words) {
    const t = cur ? cur + " " + wd : wd
    if (g.measureText(t).width > w - 80 && cur) { lines.push(cur); cur = wd } else cur = t
  }
  if (cur) lines.push(cur)
  const shown = lines.slice(0, 2)
  const bh = shown.length === 1 ? 96 : 146
  const top = h - 40 - bh
  g.fillStyle = "#2b2d42"
  g.beginPath()
  g.roundRect(6, top, w - 12, bh, 34)
  g.moveTo(w / 2 - 26, top + bh - 4)
  g.lineTo(w / 2, h - 4)
  g.lineTo(w / 2 + 26, top + bh - 4)
  g.fill()
  g.fillStyle = "#ffffff"
  g.beginPath()
  g.roundRect(14, top + 8, w - 28, bh - 16, 28)
  g.moveTo(w / 2 - 16, top + bh - 10)
  g.lineTo(w / 2, h - 18)
  g.lineTo(w / 2 + 16, top + bh - 10)
  g.fill()
  g.fillStyle = "#2b2d42"
  g.textAlign = "center"
  g.textBaseline = "middle"
  shown.forEach((l, i) => g.fillText(l, w / 2, top + bh / 2 + (i - (shown.length - 1) / 2) * 48))
  return finish(c)
}

/** The billboard: a title and a grid of names. */
export function billboardTexture(title: string, names: string[], bg: string) {
  const w = 1024, h = 512
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const g = c.getContext("2d")!
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  g.fillStyle = "#2b2d42"
  g.textAlign = "center"
  g.textBaseline = "top"
  g.font = "700 64px " + family
  g.fillText(title, w / 2, 34)
  g.font = "600 40px " + family
  names.forEach((n, i) => {
    const col = i % 3, row = Math.floor(i / 3)
    const x = 180 + col * 330, y = 150 + row * 110
    g.fillStyle = "#fff4e0"
    g.beginPath()
    g.roundRect(x - 150, y - 12, 300, 80, 18)
    g.fill()
    g.fillStyle = "#2b2d42"
    g.fillText(n, x, y + 6)
  })
  return finish(c)
}

/** A 3-step ramp for toon shading. */
let ramp: THREE.DataTexture | null = null
export function toonRamp() {
  if (ramp) return ramp
  ramp = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat)
  ramp.minFilter = THREE.NearestFilter
  ramp.magFilter = THREE.NearestFilter
  ramp.generateMipmaps = false
  ramp.needsUpdate = true
  return ramp
}

const mats = new Map<string, THREE.MeshToonMaterial>()
/** Shared toon material per colour. */
export function toon(color: string, opts: { transparent?: boolean } = {}) {
  const k = color + (opts.transparent ? "t" : "")
  let m = mats.get(k)
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), transparent: !!opts.transparent })
    mats.set(k, m)
  }
  return m
}
