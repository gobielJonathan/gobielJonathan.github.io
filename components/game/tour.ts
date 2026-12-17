import * as THREE from "three"
import { MILESTONES, CABINETS, SHRINE, SPOTS } from "./data"

/** A guided path that visits every stop in order. Scroll moves the player along it. */
export type Stop = { id: string; label: string; x: number; z: number; u: number }

const P = (x: number, z: number) => new THREE.Vector3(x, 0, z)
const STOP_DEFS: { id: string; label: string; x: number; z: number }[] = [
  { id: "start", label: "Start", x: 0, z: 5 },
  { id: "about", label: "About", x: 0, z: -3.5 },
  { id: "career", label: "Career", x: MILESTONES[0].x, z: 3 },
  { id: "now", label: "Now", x: MILESTONES[MILESTONES.length - 1].x, z: 3 },
  { id: "workshop", label: "Bots", x: 11, z: -4.1 },
  { id: "arcade", label: "Arcade", x: CABINETS[0].x, z: 1.3 },
  { id: "skills", label: "Skills", x: SHRINE.x, z: SHRINE.z - 1.7 },
  { id: "mailbox", label: "Contact", x: -6, z: 13.1 },
]

const pts = [
  P(0, 5),
  P(0, 1.2),
  P(0, -3.5),
  P(0.9, 0.4),
  P(4, 3),
  ...MILESTONES.map((m) => P(m.x, 3)),
  P(27.4, -0.4),
  P(20, -3.2),
  P(15, -4),
  P(11, -4.1),
  P(6.5, -3),
  P(2, -1.8),
  P(-4, -1.2),
  P(-7.4, 1.3),
  ...CABINETS.map((c) => P(c.x, 1.3)),
  P(-16, 3.2),
  P(SHRINE.x, SHRINE.z - 1.7),
  P(-9.5, 8.6),
  P(-6, 13.1),
]

export const TOUR_CURVE = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5)
export const TOUR_LEN = TOUR_CURVE.getLength()
const N = 900
const SAMPLES = TOUR_CURVE.getSpacedPoints(N)

/** Point at arc-length fraction u (0..1). */
export function tourPoint(u: number, out: { x: number; z: number }) {
  const f = Math.min(1, Math.max(0, u)) * N
  const i = Math.min(N - 1, Math.floor(f))
  const t = f - i
  const a = SAMPLES[i], b = SAMPLES[i + 1]
  out.x = a.x + (b.x - a.x) * t
  out.z = a.z + (b.z - a.z) * t
  return out
}

/** Arc-length fraction of the path point nearest to (x, z). */
export function nearestU(x: number, z: number) {
  let best = 0, bd = Infinity
  for (let i = 0; i <= N; i++) {
    const d = (SAMPLES[i].x - x) ** 2 + (SAMPLES[i].z - z) ** 2
    if (d < bd) { bd = d; best = i }
  }
  return best / N
}

export const STOPS: Stop[] = STOP_DEFS.map((s) => ({ ...s, u: nearestU(s.x, s.z) }))

/** Where a scroll gesture settles: every stop plus every sign and cabinet the path passes. */
export const SNAPS: number[] = [
  ...STOPS.map((s) => s.u),
  ...SPOTS.filter((s) => s.id.startsWith("m-") || s.id.startsWith("project-")).map((s) => nearestU(s.x, s.z + 0.2)),
].sort((a, b) => a - b)
