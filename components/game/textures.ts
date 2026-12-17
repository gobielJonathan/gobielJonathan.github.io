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
