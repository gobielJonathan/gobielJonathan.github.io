import * as THREE from "three"
import { SPAWN } from "./data"

export type Input = {
  keys: Set<string>
  joy: { x: number; y: number }
  jump: boolean
  act: boolean
  run: boolean
}

export type Game = {
  input: Input
  pos: THREE.Vector3
  vel: THREE.Vector2
  vy: number
  grounded: boolean
  heading: number
  camYaw: number
  camDrag: number
  near: string | null
  cardOpen: boolean
  collected: Set<string>
  speed: number
  landed: number
  started: boolean
  mobile: boolean
  /** scroll-driven guided tour: u is the arc-length fraction along the path */
  tour: { active: boolean; u: number; target: number }
  visited: Set<string>
  duck: boolean
}

export function createGame(mobile: boolean): Game {
  return {
    input: { keys: new Set(), joy: { x: 0, y: 0 }, jump: false, act: false, run: false },
    pos: new THREE.Vector3(SPAWN.x, 0, SPAWN.z),
    vel: new THREE.Vector2(),
    vy: 0,
    grounded: true,
    heading: Math.PI,
    camYaw: 0,
    camDrag: 0,
    near: null,
    cardOpen: false,
    collected: new Set(),
    speed: 0,
    landed: 0,
    started: false,
    mobile,
    tour: { active: false, u: 0, target: 0 },
    visited: new Set(),
    duck: false,
  }
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const damp = (a: number, b: number, l: number, dt: number) => a + (b - a) * (1 - Math.exp(-l * dt))
export function dampAngle(a: number, b: number, l: number, dt: number) {
  let d = b - a
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return a + d * (1 - Math.exp(-l * dt))
}

// ── Collision world (XZ plane) ─────────────────────────────────────
export type Circle = { kind: "c"; x: number; z: number; r: number }
export type Box = { kind: "b"; x0: number; x1: number; z0: number; z1: number }
export type Collider = Circle | Box

/** Push a circle (x,z,r) out of a collider. Returns true when it moved. */
export function resolve(p: { x: number; z: number }, r: number, c: Collider): { nx: number; nz: number } | null {
  if (c.kind === "c") {
    const dx = p.x - c.x
    const dz = p.z - c.z
    const d = Math.hypot(dx, dz)
    const min = r + c.r
    if (d >= min || d === 0) return null
    const nx = dx / d
    const nz = dz / d
    p.x = c.x + nx * min
    p.z = c.z + nz * min
    return { nx, nz }
  }
  const cx = clamp(p.x, c.x0, c.x1)
  const cz = clamp(p.z, c.z0, c.z1)
  const dx = p.x - cx
  const dz = p.z - cz
  const d = Math.hypot(dx, dz)
  if (d >= r) return null
  if (d > 1e-5) {
    const nx = dx / d
    const nz = dz / d
    p.x = cx + nx * r
    p.z = cz + nz * r
    return { nx, nz }
  }
  // centre inside the box: push out along the shallowest side
  const l = p.x - c.x0, rr = c.x1 - p.x, t = p.z - c.z0, b = c.z1 - p.z
  const m = Math.min(l, rr, t, b)
  if (m === l) { p.x = c.x0 - r; return { nx: -1, nz: 0 } }
  if (m === rr) { p.x = c.x1 + r; return { nx: 1, nz: 0 } }
  if (m === t) { p.z = c.z0 - r; return { nx: 0, nz: -1 } }
  p.z = c.z1 + r
  return { nx: 0, nz: 1 }
}
