/** Mutable, per-frame navigation state shared by the DOM overlay and the 3D scene (kept out of React state on purpose). */
export type Nav = {
  p: number
  target: number
  focusId: string | null
  lastFocusId: string | null
  focusT: number
  yaw: number
  pitch: number
  dragging: boolean
  freeLook: boolean
  hovered: string | null
  gold: boolean
  mouseX: number
  mouseY: number
  pulse: Record<string, number>
  mobile: boolean
  lowPower: boolean
}

export function createNav(mobile: boolean): Nav {
  return {
    p: 0,
    target: 0,
    focusId: null,
    lastFocusId: null,
    focusT: 0,
    yaw: 0,
    pitch: 0,
    dragging: false,
    freeLook: false,
    hovered: null,
    gold: false,
    mouseX: 0,
    mouseY: 0,
    pulse: {},
    mobile,
    lowPower: mobile,
  }
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** Frame-rate independent exponential smoothing. */
export const damp = (from: number, to: number, lambda: number, dt: number) => from + (to - from) * (1 - Math.exp(-lambda * dt))
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
