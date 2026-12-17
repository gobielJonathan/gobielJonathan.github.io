"use client"

import * as THREE from "three"
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  BILLBOARD, C, CABINETS, DOCK, DUCK, HOUSE, ISLAND_R, MAILBOX, MILESTONES, MILESTONE_Z, ROAD_Z, SIGNPOST, SKILLS, SPOTS, WORKSHOP, ARCHIVE,
  NPCS, ROAD_SIGN, SHRINE, TITLES,
} from "./data"
import { billboardTexture, bubbleTexture, signTexture, toon } from "./textures"
import { TOUR_LEN, tourPoint } from "./tour"
import { clamp, damp, dampAngle, resolve, type Collider, type Game } from "./state"

export type WorldProps = {
  game: Game
  onNear: (id: string | null) => void
  onCollect: (id: string) => void
  placePrompt: (x: number, y: number, visible: boolean) => void
  onStep?: () => void
  onJump?: () => void
  low: boolean
}

const STONE = "#c9b8a0"

// deterministic randomness so the island looks the same on every visit
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

// ── Static colliders ──────────────────────────────────────────────
const TREES_ALL: [number, number, number][] = [
  [-20, -12, 1], [-23, -3, 0.9], [-19, 9, 1.1], [-14, 15, 1], [-25, 5, 0.8], [-6, -17, 1.2], [4, -18, 1], [15, -19, 0.9], [21, -13, 1.1],
  [25, -6, 0.9], [19, 12, 1], [9, 13, 0.8], [24, 15, 1], [-10, 22, 1], [7, 23, 1.1], [-21, 16, 0.9], [-16, -18, 1], [-27, -9, 0.8],
  [28, 0, 0.7], [16, 23, 0.9], [-4, 25, 0.8], [-12, -22, 0.9], [11, -23, 1],
]
const ROCKS: [number, number, number][] = [[-7, 6, 0.5], [17, -2, 0.6], [-24, 10, 0.7], [5, 27, 0.6], [-15, -10, 0.5], [22, 20, 0.6]]

export function buildColliders(mobile: boolean) {
  const trees = mobile ? TREES_ALL.filter((_, i) => i % 3 !== 2) : TREES_ALL
  const cs: Collider[] = [
    { kind: "b", x0: HOUSE.x - HOUSE.w / 2, x1: HOUSE.x + HOUSE.w / 2, z0: HOUSE.z - HOUSE.d / 2, z1: HOUSE.z + HOUSE.d / 2 },
    { kind: "b", x0: WORKSHOP.x - WORKSHOP.w / 2, x1: WORKSHOP.x + WORKSHOP.w / 2, z0: WORKSHOP.z - WORKSHOP.d / 2, z1: WORKSHOP.z + WORKSHOP.d / 2 },
    ...MILESTONES.map((m) => ({ kind: "c" as const, x: m.x, z: MILESTONE_Z, r: 0.2 })),
    ...CABINETS.map((c) => ({ kind: "b" as const, x0: c.x - 0.62, x1: c.x + 0.62, z0: c.z - 0.48, z1: c.z + 0.5 })),
    { kind: "c", x: BILLBOARD.x - 2.2, z: BILLBOARD.z, r: 0.2 },
    { kind: "c", x: BILLBOARD.x + 2.2, z: BILLBOARD.z, r: 0.2 },
    { kind: "c", x: MAILBOX.x, z: MAILBOX.z, r: 0.35 },
    { kind: "c", x: SIGNPOST.x, z: SIGNPOST.z, r: 0.22 },
    { kind: "c", x: ROAD_SIGN.x, z: ROAD_SIGN.z, r: 0.22 },
    { kind: "c", x: SHRINE.x, z: SHRINE.z, r: 0.95 },
    ...NPCS.map((n) => ({ kind: "c" as const, x: n.x, z: n.z, r: 0.4 })),
    ...trees.map(([x, z]) => ({ kind: "c" as const, x, z, r: 0.45 })),
    ...ROCKS.map(([x, z, s]) => ({ kind: "c" as const, x, z, r: s * 0.9 })),
  ]
  return { colliders: cs, trees }
}

/** Keeps things on the island (or on the dock). */
function keepOnIsland(p: { x: number; z: number }, r: number) {
  const onDock = Math.abs(p.x - DOCK.x) < DOCK.w / 2 - r * 0.6 && p.z > 20 && p.z < DOCK.z1 - r
  if (onDock) return null
  const d = Math.hypot(p.x, p.z)
  const max = ISLAND_R - r
  if (d <= max) {
    if (p.z > DOCK.z1 - r && Math.abs(p.x - DOCK.x) < DOCK.w / 2) p.z = DOCK.z1 - r
    return null
  }
  p.x = (p.x / d) * max
  p.z = (p.z / d) * max
  return { nx: -p.x / d, nz: -p.z / d }
}

// ── Dynamic props (crates and beach balls) ─────────────────────────
export type Prop = { kind: "crate" | "ball"; x: number; z: number; vx: number; vz: number; r: number; h: number; mesh: THREE.Object3D | null }
export function buildProps(mobile: boolean): Prop[] {
  const p: Prop[] = [
    { kind: "crate", x: 3.6, z: 8.6, vx: 0, vz: 0, r: 0.5, h: 0.8, mesh: null },
    { kind: "crate", x: 4.6, z: 8.9, vx: 0, vz: 0, r: 0.5, h: 0.8, mesh: null },
    { kind: "crate", x: 4.1, z: 9.9, vx: 0, vz: 0, r: 0.5, h: 0.8, mesh: null },
    { kind: "ball", x: -2.6, z: 8.4, vx: 0, vz: 0, r: 0.45, h: 0.9, mesh: null },
    { kind: "ball", x: 7, z: 11, vx: 0, vz: 0, r: 0.45, h: 0.9, mesh: null },
    { kind: "ball", x: -1.5, z: 24, vx: 0, vz: 0, r: 0.45, h: 0.9, mesh: null },
    { kind: "crate", x: 18, z: 5.6, vx: 0, vz: 0, r: 0.5, h: 0.8, mesh: null },
  ]
  return mobile ? p.slice(0, 5) : p
}

function useBallTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas")
    c.width = 256
    c.height = 128
    const g = c.getContext("2d")!
    const cols = [C.coral, C.white, C.sun, C.white, C.teal, C.white]
    cols.forEach((col, i) => {
      g.fillStyle = col
      g.fillRect((i * 256) / cols.length, 0, 256 / cols.length + 1, 128)
    })
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
}

function Props({ props, colliders }: { props: Prop[]; colliders: Collider[] }) {
  const ballTex = useBallTexture()
  const ballMat = useMemo(() => {
    const m = toon(C.white).clone()
    m.map = ballTex
    return m
  }, [ballTex])
  const axis = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05)
    for (const p of props) {
      p.x += p.vx * dt
      p.z += p.vz * dt
      const f = Math.exp(-(p.kind === "ball" ? 0.9 : 3.2) * dt)
      p.vx *= f
      p.vz *= f
      for (const c of colliders) {
        const n = resolve(p, p.r, c)
        if (n) bounce(p, n)
      }
      const n = keepOnIsland(p, p.r)
      if (n) bounce(p, n)
    }
    for (let i = 0; i < props.length; i++)
      for (let j = i + 1; j < props.length; j++) {
        const a = props[i], b = props[j]
        const dx = b.x - a.x, dz = b.z - a.z
        const d = Math.hypot(dx, dz), min = a.r + b.r
        if (d > 0 && d < min) {
          const nx = dx / d, nz = dz / d, push = (min - d) / 2
          a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push
          const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz
          if (rel < 0) { a.vx += rel * nx * 0.8; a.vz += rel * nz * 0.8; b.vx -= rel * nx * 0.8; b.vz -= rel * nz * 0.8 }
        }
      }
    for (const p of props) {
      if (!p.mesh) continue
      p.mesh.position.x = p.x
      p.mesh.position.z = p.z
      const sp = Math.hypot(p.vx, p.vz)
      if (p.kind === "ball" && sp > 0.01) {
        axis.set(p.vz, 0, -p.vx).normalize()
        p.mesh.rotateOnWorldAxis(axis, (sp * dt) / p.r)
      } else if (p.kind === "crate") p.mesh.rotation.y += (p.vx - p.vz) * dt * 0.15
    }
  })
  return (
    <>
      {props.map((p, i) =>
        p.kind === "ball" ? (
          <mesh key={i} ref={(m) => { p.mesh = m }} position={[p.x, p.r, p.z]} material={ballMat} castShadow>
            <sphereGeometry args={[p.r, 16, 12]} />
          </mesh>
        ) : (
          <group key={i} ref={(m) => { p.mesh = m }} position={[p.x, 0, p.z]}>
            <mesh position={[0, 0.4, 0]} material={toon(C.wood)} castShadow receiveShadow>
              <boxGeometry args={[0.8, 0.8, 0.8]} />
            </mesh>
            <mesh position={[0, 0.4, 0]} material={toon(C.woodDark)}>
              <boxGeometry args={[0.84, 0.14, 0.84]} />
            </mesh>
          </group>
        ),
      )}
    </>
  )
}
function bounce(p: Prop, n: { nx: number; nz: number }) {
  const vn = p.vx * n.nx + p.vz * n.nz
  if (vn < 0) {
    p.vx -= 1.6 * vn * n.nx
    p.vz -= 1.6 * vn * n.nz
  }
}

// ── FX: little dust puffs ──────────────────────────────────────────
export type Fx = { spawn: (x: number, y: number, z: number, s?: number, color?: string) => void }
function Puffs({ fx, count }: { fx: { current: Fx | null }; count: number }) {
  const meshes = useRef<(THREE.Mesh | null)[]>([])
  const life = useMemo(() => new Float32Array(count), [count])
  const vel = useMemo(() => new Float32Array(count * 3), [count])
  const mats = useMemo(() => Array.from({ length: count }, () => new THREE.MeshToonMaterial({ color: C.white, transparent: true, depthWrite: false })), [count])
  const next = useRef(0)
  useEffect(() => {
    fx.current = {
      spawn: (x, y, z, s = 1, color = C.white) => {
        const i = next.current++ % count
        const m = meshes.current[i]
        if (!m) return
        m.position.set(x, y, z)
        m.userData.s = s
        mats[i].color.set(color)
        life[i] = 1
        vel[i * 3] = (Math.random() - 0.5) * 1.2 * s
        vel[i * 3 + 1] = 0.8 + Math.random() * 0.6
        vel[i * 3 + 2] = (Math.random() - 0.5) * 1.2 * s
      },
    }
  }, [fx, count, life, vel, mats])
  useFrame((_, dt) => {
    for (let i = 0; i < count; i++) {
      const m = meshes.current[i]
      if (!m) continue
      if (life[i] <= 0) { m.visible = false; continue }
      life[i] -= dt * 2.2
      m.visible = true
      m.position.x += vel[i * 3] * dt
      m.position.y += vel[i * 3 + 1] * dt
      m.position.z += vel[i * 3 + 2] * dt
      const s = (m.userData.s as number) * (0.25 + (1 - life[i]) * 0.55)
      m.scale.setScalar(s)
      mats[i].opacity = Math.max(0, life[i]) * 0.9
    }
  })
  return (
    <>
      {mats.map((mat, i) => (
        <mesh key={i} ref={(m) => { meshes.current[i] = m }} material={mat} visible={false}>
          <icosahedronGeometry args={[0.35, 0]} />
        </mesh>
      ))}
    </>
  )
}

// ── The player: a small toy-like person in a beanie ────────────────
function Player({ game, colliders, props, fx, occluders, onNear, placePrompt, onStep, onJump }: WorldProps & { colliders: Collider[]; props: Prop[]; fx: { current: Fx | null }; occluders: THREE.Object3D[] }) {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const sun = useRef<THREE.DirectionalLight>(null)
  const { camera, scene, size } = useThree()
  const tmp = useMemo(() => ({ tp: { x: 0, z: 0 }, v: new THREE.Vector3(), head: new THREE.Vector3(), dir: new THREE.Vector3(), ray: new THREE.Raycaster(), proj: new THREE.Vector3() }), [])
  const anim = useRef({ phase: 0, stepT: 0, squash: 0, near: null as string | null })

  useEffect(() => {
    if (sun.current) scene.add(sun.current.target)
  }, [scene])

  useFrame((state, raw) => {
    const dt = Math.min(raw, 0.05)
    const g = game
    const inp = g.input
    // 1) intent from keys or joystick, relative to the camera
    let ix = 0, iz = 0
    if (!g.cardOpen) {
      if (inp.keys.has("KeyW") || inp.keys.has("ArrowUp")) iz -= 1
      if (inp.keys.has("KeyS") || inp.keys.has("ArrowDown")) iz += 1
      if (inp.keys.has("KeyA") || inp.keys.has("ArrowLeft")) ix -= 1
      if (inp.keys.has("KeyD") || inp.keys.has("ArrowRight")) ix += 1
      ix += inp.joy.x
      iz += inp.joy.y
    }
    const len = Math.hypot(ix, iz)
    if (len > 1) { ix /= len; iz /= len }
    // scroll tour: any manual input hands control back to free roam
    const tour = g.tour
    if (len > 0.05 && tour.active) tour.active = false
    const touring = tour.active && !g.cardOpen
    const run = inp.keys.has("ShiftLeft") || inp.keys.has("ShiftRight") || inp.run || Math.hypot(inp.joy.x, inp.joy.y) > 0.92
    const sp = run ? 8.2 : 4.6
    const cy = Math.cos(g.camYaw), sy = Math.sin(g.camYaw)
    const wx = ix * cy + iz * sy
    const wz = -ix * sy + iz * cy
    let p: { x: number; z: number }
    if (touring) {
      const maxV = 11 / TOUR_LEN
      tour.u += clamp((tour.target - tour.u) * 3.2, -maxV, maxV) * dt
      tourPoint(tour.u, tmp.tp)
      p = { x: damp(g.pos.x, tmp.tp.x, 9, dt), z: damp(g.pos.z, tmp.tp.z, 9, dt) }
      g.vel.x = (p.x - g.pos.x) / Math.max(dt, 1e-3)
      g.vel.y = (p.z - g.pos.z) / Math.max(dt, 1e-3)
      g.camYaw = dampAngle(g.camYaw, 0, 1.2, dt)
    } else {
      g.vel.x = damp(g.vel.x, wx * sp, 12, dt)
      g.vel.y = damp(g.vel.y, wz * sp, 12, dt)
      p = { x: g.pos.x + g.vel.x * dt, z: g.pos.z + g.vel.y * dt }
    }

    // 2) jump + gravity
    if (inp.jump && g.grounded && !g.cardOpen) {
      g.vy = 8.6
      g.grounded = false
      anim.current.squash = -0.6
      onJump?.()
      for (let i = 0; i < 4; i++) fx.current?.spawn(p.x, 0.1, p.z, 0.8)
    }
    inp.jump = false
    if (!g.grounded) {
      g.vy -= 26 * dt
      g.pos.y += g.vy * dt
      if (g.pos.y <= 0) {
        g.pos.y = 0
        g.vy = 0
        g.grounded = true
        anim.current.squash = 1
        for (let i = 0; i < 6; i++) fx.current?.spawn(p.x, 0.1, p.z, 1)
      }
    }

    // 3) collisions: world, then shove props
    if (!touring) for (const c of colliders) resolve(p, 0.42, c)
    for (const pr of props) {
      if (g.pos.y > pr.h * 0.9) continue
      const dx = pr.x - p.x, dz = pr.z - p.z
      const d = Math.hypot(dx, dz), min = pr.r + 0.42
      if (d > 0 && d < min) {
        const nx = dx / d, nz = dz / d
        const push = Math.max(0, g.vel.x * nx + g.vel.y * nz)
        pr.vx += nx * (push * (pr.kind === "ball" ? 1.5 : 0.9) + 0.6)
        pr.vz += nz * (push * (pr.kind === "ball" ? 1.5 : 0.9) + 0.6)
        p.x = pr.x - nx * min
        p.z = pr.z - nz * min
      }
    }
    keepOnIsland(p, 0.42)
    const moved = Math.hypot(p.x - g.pos.x, p.z - g.pos.z) / Math.max(dt, 1e-3)
    g.pos.x = p.x
    g.pos.z = p.z
    g.speed = moved

    // 4) animate the little body
    const a = anim.current
    if (moved > 0.3) g.heading = dampAngle(g.heading, Math.atan2(g.vel.x, g.vel.y), 14, dt)
    a.phase += dt * moved * 2.4
    const swing = Math.sin(a.phase) * clamp(moved / 4, 0, 1) * 0.9
    a.squash = damp(a.squash, 0, 9, dt)
    if (root.current) {
      root.current.position.copy(g.pos)
      root.current.rotation.y = g.heading
    }
    if (body.current) {
      body.current.position.y = Math.abs(Math.sin(a.phase)) * 0.08 * clamp(moved / 4, 0, 1)
      body.current.scale.set(1 + a.squash * 0.12, 1 - a.squash * 0.14, 1 + a.squash * 0.12)
    }
    if (legL.current) legL.current.rotation.x = g.grounded ? swing : 0.5
    if (legR.current) legR.current.rotation.x = g.grounded ? -swing : -0.3
    if (armL.current) armL.current.rotation.x = g.grounded ? -swing : -2.4
    if (armR.current) armR.current.rotation.x = g.grounded ? swing : -2.4

    // footstep puffs
    if (g.grounded && moved > 1.5) {
      a.stepT -= dt
      if (a.stepT <= 0) {
        a.stepT = run ? 0.16 : 0.26
        fx.current?.spawn(g.pos.x - g.vel.x * 0.04, 0.08, g.pos.z - g.vel.y * 0.04, run ? 0.9 : 0.6)
        onStep?.()
      }
    }

    // 5) camera: follow from behind-above, pulled in when a prop blocks the view
    const D = g.mobile ? 12 : 10.5
    const H = g.mobile ? 9 : 7.2
    tmp.head.set(g.pos.x, g.pos.y + 1.2, g.pos.z)
    tmp.v.set(g.pos.x + Math.sin(g.camYaw) * D, g.pos.y + H, g.pos.z + Math.cos(g.camYaw) * D)
    tmp.dir.subVectors(tmp.v, tmp.head)
    const full = tmp.dir.length()
    tmp.dir.normalize()
    tmp.ray.set(tmp.head, tmp.dir)
    tmp.ray.far = full
    const hit = tmp.ray.intersectObjects(occluders, true)[0]
    if (hit) tmp.v.copy(tmp.head).addScaledVector(tmp.dir, Math.max(2.2, hit.distance - 0.4))
    camera.position.lerp(tmp.v, 1 - Math.exp(-7 * dt))
    camera.lookAt(g.pos.x, g.pos.y + 1, g.pos.z)
    const cam = camera as THREE.PerspectiveCamera
    const fov = size.width < size.height ? 58 : 42
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix() }

    // sun follows so the shadow map stays sharp around the player
    if (sun.current) {
      sun.current.position.set(g.pos.x + 9, 16, g.pos.z + 7)
      sun.current.target.position.set(g.pos.x, 0, g.pos.z)
      sun.current.target.updateMatrixWorld()
    }

    // 6) nearest landmark → prompt
    let best: string | null = null, bd = Infinity
    for (const s of SPOTS) {
      const d = Math.hypot(s.x - g.pos.x, s.z - g.pos.z)
      if (d < s.r && d < bd) { bd = d; best = s.id }
    }
    if (best !== a.near) { a.near = best; g.near = best; onNear(best) }
    if (best && !g.cardOpen) {
      tmp.proj.set(g.pos.x, g.pos.y - 0.15, g.pos.z).project(camera)
      placePrompt(((tmp.proj.x + 1) / 2) * size.width, ((1 - tmp.proj.y) / 2) * size.height, true)
    } else placePrompt(0, 0, false)
    void state
  })

  const shirt = toon(C.coral), skin = toon(C.skin), ink = toon(C.ink), hat = toon(C.teal), pom = toon(C.sun)
  return (
    <>
      <directionalLight
        ref={sun}
        intensity={1.9}
        color="#fff6e6"
        castShadow
        shadow-mapSize={[game.mobile ? 1024 : 2048, game.mobile ? 1024 : 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-near={1}
        shadow-camera-far={50}
        shadow-bias={-0.0006}
      />
      <group ref={root}>
        <group ref={body}>
          {/* legs */}
          <group ref={legL} position={[-0.13, 0.42, 0]}>
            <mesh position={[0, -0.2, 0]} material={ink} castShadow>
              <boxGeometry args={[0.16, 0.42, 0.18]} />
            </mesh>
          </group>
          <group ref={legR} position={[0.13, 0.42, 0]}>
            <mesh position={[0, -0.2, 0]} material={ink} castShadow>
              <boxGeometry args={[0.16, 0.42, 0.18]} />
            </mesh>
          </group>
          {/* torso + backpack */}
          <mesh position={[0, 0.72, 0]} material={shirt} castShadow>
            <capsuleGeometry args={[0.26, 0.22, 4, 10]} />
          </mesh>
          <mesh position={[0, 0.76, -0.27]} material={pom} castShadow>
            <boxGeometry args={[0.36, 0.38, 0.16]} />
          </mesh>
          {/* arms */}
          <group ref={armL} position={[-0.33, 0.9, 0]}>
            <mesh position={[0, -0.18, 0]} material={skin} castShadow>
              <capsuleGeometry args={[0.07, 0.24, 3, 6]} />
            </mesh>
          </group>
          <group ref={armR} position={[0.33, 0.9, 0]}>
            <mesh position={[0, -0.18, 0]} material={skin} castShadow>
              <capsuleGeometry args={[0.07, 0.24, 3, 6]} />
            </mesh>
          </group>
          {/* head */}
          <mesh position={[0, 1.27, 0]} material={skin} castShadow>
            <sphereGeometry args={[0.3, 16, 12]} />
          </mesh>
          {[-0.1, 0.1].map((x) => (
            <mesh key={x} position={[x, 1.3, 0.27]} material={ink}>
              <sphereGeometry args={[0.04, 8, 6]} />
            </mesh>
          ))}
          <mesh position={[0, 1.2, 0.29]} material={toon(C.coral)}>
            <sphereGeometry args={[0.035, 8, 6]} />
          </mesh>
          {/* beanie with a pom-pom */}
          <mesh position={[0, 1.36, 0]} material={hat} castShadow>
            <sphereGeometry args={[0.31, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.1]} />
          </mesh>
          <mesh position={[0, 1.38, 0]} material={hat}>
            <torusGeometry args={[0.29, 0.05, 6, 20]} />
          </mesh>
          <mesh position={[0, 1.7, 0]} material={pom} castShadow>
            <sphereGeometry args={[0.09, 8, 6]} />
          </mesh>
        </group>
      </group>
    </>
  )
}

// ── Landmarks ─────────────────────────────────────────────────────
function useSign(lines: { text: string; size: number; color?: string }[], w: number, h: number, bg: string) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const t = useMemo(() => signTexture(lines, w, h, bg), [JSON.stringify(lines), w, h, bg])
  useEffect(() => () => t.dispose(), [t])
  return t
}

function Occluder({ occluders, children, ...rest }: { occluders: THREE.Object3D[]; children: React.ReactNode } & Record<string, unknown>) {
  return (
    <group
      {...rest}
      ref={(g) => {
        if (g && !occluders.includes(g)) occluders.push(g)
      }}
    >
      {children}
    </group>
  )
}

function House({ occluders }: { occluders: THREE.Object3D[] }) {
  const sign = useSign([{ text: "ABOUT ME", size: 90 }], 512, 160, C.sun)
  const { x, z, w, d } = HOUSE
  return (
    <Occluder occluders={occluders} position={[x, 0, z]}>
      <mesh position={[0, 1.3, 0]} material={toon(C.cream)} castShadow receiveShadow>
        <boxGeometry args={[w, 2.6, d]} />
      </mesh>
      <mesh position={[0, 4.15, 0]} rotation-x={-Math.PI / 2} material={toon(C.coral)} castShadow>
        <cylinderGeometry args={[3.1, 3.1, d + 0.5, 3]} />
      </mesh>
      <mesh position={[1.4, 4.4, -0.6]} material={toon(C.woodDark)} castShadow>
        <boxGeometry args={[0.5, 1.4, 0.5]} />
      </mesh>
      <mesh position={[0, 0.85, d / 2 + 0.02]} material={toon(C.wood)}>
        <boxGeometry args={[0.95, 1.7, 0.08]} />
      </mesh>
      <mesh position={[0.3, 0.85, d / 2 + 0.08]} material={toon(C.sun)}>
        <sphereGeometry args={[0.06, 8, 6]} />
      </mesh>
      {[-1.6, 1.6].map((wx) => (
        <group key={wx} position={[wx, 1.45, d / 2 + 0.02]}>
          <mesh material={toon(C.white)}>
            <boxGeometry args={[0.9, 0.9, 0.06]} />
          </mesh>
          <mesh position={[0, 0, 0.03]} material={toon(C.sky)}>
            <boxGeometry args={[0.72, 0.72, 0.04]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.15, d / 2 + 0.05]}>
        <planeGeometry args={[1.6, 0.5]} />
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
      {/* doormat */}
      <mesh position={[0, 0.02, d / 2 + 0.6]} rotation-x={-Math.PI / 2} material={toon(C.teal)} receiveShadow>
        <planeGeometry args={[1.2, 0.7]} />
      </mesh>
    </Occluder>
  )
}

function Workshop({ occluders, robots }: { occluders: THREE.Object3D[]; robots: number }) {
  const sign = useSign([{ text: "BOT WORKSHOP", size: 70 }], 640, 150, C.teal)
  const { x, z, w, d, trackZ } = WORKSHOP
  const bots = useRef<(THREE.Group | null)[]>([])
  useFrame((s) => {
    const t = s.clock.elapsedTime
    bots.current.forEach((b, i) => {
      if (!b) return
      const a = t * 0.6 + (i / robots) * Math.PI * 2
      // the one at the "human gate" waits a moment each lap
      b.position.set(x + Math.cos(a) * 2.1, Math.abs(Math.sin(t * 6 + i)) * 0.06, trackZ + Math.sin(a) * 1.1)
      b.rotation.y = -a
    })
  })
  const colors = [C.coral, C.sun, C.plum, C.teal, C.white]
  return (
    <>
      <Occluder occluders={occluders} position={[x, 0, z]}>
        <mesh position={[0, 1.1, 0]} material={toon(C.cream)} castShadow receiveShadow>
          <boxGeometry args={[w, 2.2, d]} />
        </mesh>
        <mesh position={[0, 2.35, 0]} rotation-x={0.12} material={toon(C.teal)} castShadow>
          <boxGeometry args={[w + 0.5, 0.25, d + 0.6]} />
        </mesh>
        <mesh position={[0, 0.8, d / 2 + 0.02]} material={toon(C.ink)}>
          <boxGeometry args={[2.2, 1.6, 0.05]} />
        </mesh>
        <mesh position={[0, 1.85, d / 2 + 0.05]}>
          <planeGeometry args={[2.4, 0.56]} />
          <meshBasicMaterial map={sign} toneMapped={false} />
        </mesh>
      </Occluder>
      {/* the loop track */}
      <mesh position={[x, 0.015, trackZ]} rotation-x={-Math.PI / 2} scale={[2.1, 1.1, 1]} material={toon(C.ink)}>
        <ringGeometry args={[0.9, 1.08, 40]} />
      </mesh>
      {Array.from({ length: robots }, (_, i) => (
        <group key={i} ref={(g) => { bots.current[i] = g }}>
          <mesh position={[0, 0.25, 0]} material={toon(colors[i % colors.length])} castShadow>
            <boxGeometry args={[0.32, 0.34, 0.28]} />
          </mesh>
          <mesh position={[0, 0.54, 0]} material={toon(C.white)} castShadow>
            <boxGeometry args={[0.26, 0.22, 0.24]} />
          </mesh>
          <mesh position={[0.06, 0.56, 0.125]} material={toon(C.ink)}>
            <boxGeometry args={[0.05, 0.05, 0.02]} />
          </mesh>
          <mesh position={[-0.06, 0.56, 0.125]} material={toon(C.ink)}>
            <boxGeometry args={[0.05, 0.05, 0.02]} />
          </mesh>
          <mesh position={[0, 0.76, 0]} material={toon(C.coral)}>
            <sphereGeometry args={[0.04, 6, 4]} />
          </mesh>
        </group>
      ))}
    </>
  )
}

function Milestone({ m, last }: { m: (typeof MILESTONES)[number]; last: boolean }) {
  const sign = useSign(
    [
      { text: m.year, size: 96 },
      { text: m.headline, size: 46 },
      { text: m.place, size: 38, color: "#5a5d78" },
    ],
    640,
    352,
    m.now ? C.coral : C.sun,
  )
  return (
    <group position={[m.x, 0, MILESTONE_Z]}>
      <mesh position={[0, 1.05, 0]} material={toon(C.wood)} castShadow>
        <boxGeometry args={[0.16, 2.1, 0.16]} />
      </mesh>
      <mesh position={[0, 1.95, 0.1]} castShadow>
        <boxGeometry args={[2.6, 1.43, 0.08]} />
        <meshBasicMaterial attach="material-4" map={sign} toneMapped={false} />
        <meshToonMaterial attach="material-0" color={C.woodDark} />
        <meshToonMaterial attach="material-1" color={C.woodDark} />
        <meshToonMaterial attach="material-2" color={C.woodDark} />
        <meshToonMaterial attach="material-3" color={C.woodDark} />
        <meshToonMaterial attach="material-5" color={C.woodDark} />
      </mesh>
      {last ? (
        <group position={[1.15, 2.6, 0]}>
          <mesh position={[0, 0.5, 0]} material={toon(C.ink)}>
            <cylinderGeometry args={[0.03, 0.03, 1.2, 6]} />
          </mesh>
          <Flag />
        </group>
      ) : null}
    </group>
  )
}
function Flag() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = Math.sin(s.clock.elapsedTime * 3) * 0.25
  })
  return (
    <mesh ref={ref} position={[0.28, 0.9, 0]} material={toon(C.coral)}>
      <boxGeometry args={[0.55, 0.32, 0.02]} />
    </mesh>
  )
}

function Cabinet({ c, occluders }: { c: (typeof CABINETS)[number]; occluders: THREE.Object3D[] }) {
  const marquee = useSign([{ text: c.title, size: 72, color: C.ink }], 512, 150, C.cream)
  const [img, setImg] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    if (!c.image) return
    let alive = true
    new THREE.TextureLoader().load(c.image, (t) => {
      t.colorSpace = THREE.SRGBColorSpace
      if (alive) setImg(t)
      else t.dispose()
    })
    return () => {
      alive = false
    }
  }, [c.image])
  const blink = useRef<THREE.Mesh>(null)
  useFrame((s) => {
    if (blink.current) (blink.current.material as THREE.MeshToonMaterial).color.set(Math.sin(s.clock.elapsedTime * 4 + c.x) > 0 ? C.sun : C.coral)
  })
  return (
    <Occluder occluders={occluders} position={[c.x, 0, c.z]}>
      <mesh position={[0, 1.0, 0]} material={toon(c.color)} castShadow receiveShadow>
        <boxGeometry args={[1.2, 2.0, 0.95]} />
      </mesh>
      <mesh position={[0, 1.5, 0.47]} rotation-x={-0.12}>
        <planeGeometry args={[0.98, 0.66]} />
        <meshBasicMaterial map={img} color={img ? C.white : C.ink} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.5, 0.465]} rotation-x={-0.12} material={toon(C.ink)}>
        <planeGeometry args={[1.08, 0.76]} />
      </mesh>
      <mesh position={[0, 2.18, 0.4]} material={toon(C.ink)}>
        <boxGeometry args={[1.22, 0.36, 0.2]} />
      </mesh>
      <mesh position={[0, 2.18, 0.505]}>
        <planeGeometry args={[1.14, 0.32]} />
        <meshBasicMaterial map={marquee} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.98, 0.62]} rotation-x={0.35} material={toon(C.ink)}>
        <boxGeometry args={[1.2, 0.1, 0.45]} />
      </mesh>
      <mesh position={[-0.25, 1.1, 0.66]} material={toon(C.coral)}>
        <sphereGeometry args={[0.07, 8, 6]} />
      </mesh>
      <mesh ref={blink} position={[0.2, 1.06, 0.62]}>
        <cylinderGeometry args={[0.06, 0.06, 0.04, 10]} />
        <meshToonMaterial color={C.sun} />
      </mesh>
      <mesh position={[0.38, 1.06, 0.62]} material={toon(C.teal)}>
        <cylinderGeometry args={[0.06, 0.06, 0.04, 10]} />
      </mesh>
    </Occluder>
  )
}

function Billboard({ occluders }: { occluders: THREE.Object3D[] }) {
  const tex = useMemo(() => billboardTexture("MORE STUFF I BUILT", ARCHIVE.map((p) => p.title), C.plum), [])
  useEffect(() => () => tex.dispose(), [tex])
  return (
    <Occluder occluders={occluders} position={[BILLBOARD.x, 0, BILLBOARD.z]}>
      {[-2.2, 2.2].map((x) => (
        <mesh key={x} position={[x, 1.4, 0]} material={toon(C.woodDark)} castShadow>
          <boxGeometry args={[0.2, 2.8, 0.2]} />
        </mesh>
      ))}
      <mesh position={[0, 3.2, -0.05]} material={toon(C.ink)} castShadow>
        <boxGeometry args={[5.3, 2.75, 0.12]} />
      </mesh>
      <mesh position={[0, 3.2, 0.02]}>
        <planeGeometry args={[5.0, 2.5]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </Occluder>
  )
}

function Mailbox() {
  const flag = useRef<THREE.Group>(null)
  useFrame((s) => {
    if (flag.current) flag.current.rotation.z = -0.2 + Math.sin(s.clock.elapsedTime * 2) * 0.15
  })
  return (
    <group position={[MAILBOX.x, 0, MAILBOX.z]}>
      <mesh position={[0, 0.5, 0]} material={toon(C.wood)} castShadow>
        <boxGeometry args={[0.14, 1, 0.14]} />
      </mesh>
      <mesh position={[0, 1.12, 0]} material={toon(C.coral)} castShadow>
        <boxGeometry args={[0.42, 0.3, 0.7]} />
      </mesh>
      <mesh position={[0, 1.27, 0]} rotation-x={Math.PI / 2} material={toon(C.coral)} castShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.7, 12, 1, false, 0, Math.PI]} />
      </mesh>
      <group ref={flag} position={[0.23, 1.2, -0.1]}>
        <mesh position={[0, 0.2, 0]} material={toon(C.sun)}>
          <boxGeometry args={[0.03, 0.4, 0.05]} />
        </mesh>
        <mesh position={[0, 0.36, 0.1]} material={toon(C.sun)}>
          <boxGeometry args={[0.03, 0.14, 0.2]} />
        </mesh>
      </group>
    </group>
  )
}

function Signpost() {
  const t = useSign(
    [
      { text: "↑ About house", size: 46 },
      { text: "→ Career road", size: 46 },
      { text: "← Arcade", size: 46 },
      { text: "↓ Mailbox & dock", size: 46 },
    ],
    512,
    300,
    C.cream,
  )
  return (
    <group position={[SIGNPOST.x, 0, SIGNPOST.z]} rotation-y={0.25}>
      <mesh position={[0, 0.9, 0]} material={toon(C.wood)} castShadow>
        <boxGeometry args={[0.14, 1.8, 0.14]} />
      </mesh>
      <mesh position={[0, 1.55, 0.09]}>
        <planeGeometry args={[1.5, 0.88]} />
        <meshBasicMaterial map={t} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Dock() {
  const duck = useRef<THREE.Group>(null)
  useFrame((s) => {
    const t = s.clock.elapsedTime
    if (duck.current) {
      duck.current.position.y = -0.5 + Math.sin(t * 1.6) * 0.05
      duck.current.rotation.y = Math.sin(t * 0.4) * 0.6 - 0.8
    }
  })
  const len = DOCK.z1 - DOCK.z0
  return (
    <group>
      <mesh position={[DOCK.x, -0.08, (DOCK.z0 + DOCK.z1) / 2]} material={toon(C.wood)} castShadow receiveShadow>
        <boxGeometry args={[DOCK.w, 0.16, len]} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[DOCK.x, -0.15, DOCK.z0 + 0.5 + i * (len / 7)]} material={toon(C.woodDark)}>
          <boxGeometry args={[DOCK.w + 0.02, 0.04, 0.06]} />
        </mesh>
      ))}
      {[-1, 1].flatMap((sx) => [DOCK.z0 + 2, DOCK.z1 - 0.3].map((zz) => (
        <mesh key={sx + "-" + zz} position={[DOCK.x + sx * (DOCK.w / 2 - 0.1), -0.4, zz]} material={toon(C.woodDark)}>
          <cylinderGeometry args={[0.1, 0.1, 1, 8]} />
        </mesh>
      )))}
      <group ref={duck} position={[DUCK.x, -0.5, DUCK.z]} scale={1.6}>
        <mesh position={[0, 0.12, 0]} scale={[1.3, 0.85, 1]} material={toon(C.sun)} castShadow>
          <sphereGeometry args={[0.16, 12, 10]} />
        </mesh>
        <mesh position={[0.12, 0.3, 0]} material={toon(C.sun)}>
          <sphereGeometry args={[0.1, 12, 10]} />
        </mesh>
        <mesh position={[0.23, 0.29, 0]} rotation-z={-Math.PI / 2} material={toon(C.coral)}>
          <coneGeometry args={[0.045, 0.1, 8]} />
        </mesh>
        <mesh position={[0.16, 0.34, 0.07]} material={toon(C.ink)}>
          <sphereGeometry args={[0.018, 6, 4]} />
        </mesh>
      </group>
    </group>
  )
}

function Trees({ trees, occluders }: { trees: [number, number, number][]; occluders: THREE.Object3D[] }) {
  return (
    <>
      {trees.map(([x, z, s], i) => (
        <Occluder key={i} occluders={occluders} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 0.55, 0]} material={toon(C.woodDark)} castShadow>
            <cylinderGeometry args={[0.14, 0.2, 1.1, 6]} />
          </mesh>
          {i % 3 === 0 ? (
            <mesh position={[0, 1.9, 0]} material={toon(C.grassDark)} castShadow>
              <coneGeometry args={[0.95, 2.2, 7]} />
            </mesh>
          ) : (
            <mesh position={[0, 1.75, 0]} rotation-y={i} material={toon(i % 3 === 1 ? C.grassDark : "#4f9d33")} castShadow>
              <icosahedronGeometry args={[0.95, 0]} />
            </mesh>
          )}
        </Occluder>
      ))}
      {ROCKS.map(([x, z, s], i) => (
        <mesh key={"r" + i} position={[x, s * 0.35, z]} rotation-y={i} scale={[s, s * 0.7, s]} material={toon(STONE)} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
    </>
  )
}

function Flowers({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const m = ref.current
    if (!m) return
    const r = rng(7)
    const o = new THREE.Object3D()
    const cols = [C.coral, C.sun, C.white, C.plum].map((c) => new THREE.Color(c))
    let n = 0
    while (n < count) {
      const a = r() * Math.PI * 2, d = 4 + r() * 24
      const x = Math.cos(a) * d, z = Math.sin(a) * d
      if (Math.abs(z - ROAD_Z) < 2 && x > 2) continue
      if (Math.hypot(x - HOUSE.x, z - HOUSE.z) < 4.5 || Math.abs(x) < 1.5) continue
      o.position.set(x, 0.12, z)
      o.scale.setScalar(0.6 + r() * 0.6)
      o.updateMatrix()
      m.setMatrixAt(n, o.matrix)
      m.setColorAt(n, cols[n % cols.length])
      n++
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [count])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} material={toon(C.white)}>
      <icosahedronGeometry args={[0.12, 0]} />
    </instancedMesh>
  )
}

function Gems({ game, fx, onCollect, low }: { game: Game; fx: { current: Fx | null }; onCollect: (id: string) => void; low: boolean }) {
  const refs = useRef<(THREE.Group | null)[]>([])
  const sparks = useRef<(THREE.Mesh | null)[]>([])
  const initial = useMemo(() => new Set(game.collected), [game])
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime
    sparks.current.forEach((m, k) => {
      if (!m) return
      const a = t * 2.4 + k * 2.1
      m.position.set(Math.cos(a) * 0.55, 0.15 + Math.sin(a * 1.7) * 0.3, Math.sin(a) * 0.55)
      m.scale.setScalar(Math.max(0, Math.sin(t * 5 + k * 1.3)) * 1.2)
    })
    SKILLS.forEach((sk, i) => {
      const g = refs.current[i]
      if (!g) return
      if (game.collected.has(sk.id)) {
        // shrink away after pickup
        g.scale.setScalar(Math.max(0, g.scale.x - dt * 4))
        g.position.y += dt * 4
        g.visible = g.scale.x > 0.01
        return
      }
      g.rotation.y = t * 1.8 + i
      g.position.y = 0.75 + Math.sin(t * 2.2 + i) * 0.15
      if (Math.hypot(sk.x - game.pos.x, sk.z - game.pos.z) < 0.9 && game.pos.y < 1.6) {
        game.collected.add(sk.id)
        for (let k = 0; k < 8; k++) fx.current?.spawn(sk.x, 0.8, sk.z, 0.7, k % 2 ? C.plum : C.sun)
        onCollect(sk.id)
      }
    })
  })
  return (
    <>
      {SKILLS.map((sk, i) => (
        <group key={sk.id} ref={(g) => { refs.current[i] = g }} position={[sk.x, 0.75, sk.z]} visible={!initial.has(sk.id)} scale={initial.has(sk.id) ? 0 : 1}>
          <mesh material={toon(C.plum)} castShadow>
            <octahedronGeometry args={[0.34, 0]} />
          </mesh>
          <mesh scale={0.5} material={toon(C.white)}>
            <octahedronGeometry args={[0.34, 0]} />
          </mesh>
          {low
            ? null
            : [0, 1].map((k) => (
                <mesh key={k} ref={(m) => { sparks.current[i * 2 + k] = m }} material={toon(C.white)}>
                  <octahedronGeometry args={[0.07, 0]} />
                </mesh>
              ))}
          {/* soft shadow dot so the floating gem reads as "on the ground" */}
          <mesh position={[0, -0.7, 0]} rotation-x={-Math.PI / 2} material={toon(C.grassDark)}>
            <circleGeometry args={[0.28, 12]} />
          </mesh>
        </group>
      ))}
    </>
  )
}

function Clouds({ count }: { count: number }) {
  const refs = useRef<(THREE.Group | null)[]>([])
  const seeds = useMemo(() => {
    const r = rng(3)
    return Array.from({ length: count }, () => ({ x: -50 + r() * 100, z: -40 + r() * 70, y: 13 + r() * 5, s: 1 + r() * 1.2, v: 0.4 + r() * 0.5 }))
  }, [count])
  useFrame((_, dt) => {
    refs.current.forEach((g, i) => {
      if (!g) return
      g.position.x += seeds[i].v * dt
      if (g.position.x > 55) g.position.x = -55
    })
  })
  return (
    <>
      {seeds.map((c, i) => (
        <group key={i} ref={(g) => { refs.current[i] = g }} position={[c.x, c.y, c.z]} scale={c.s}>
          {[[0, 0, 0, 1.2], [1.3, -0.2, 0.2, 0.9], [-1.2, -0.3, -0.1, 0.8], [0.4, 0.5, -0.3, 0.8]].map(([x, y, z, r], k) => (
            <mesh key={k} position={[x, y, z]} material={toon(C.white)}>
              <icosahedronGeometry args={[r, 1]} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  )
}

function Ground() {
  const foam = useRef<THREE.Mesh>(null)
  useFrame((s) => {
    if (foam.current) {
      const k = 1 + Math.sin(s.clock.elapsedTime * 1.2) * 0.012
      foam.current.scale.set(k, k, 1)
    }
  })
  return (
    <>
      <mesh position={[0, -0.6, 0]} rotation-x={-Math.PI / 2} material={toon(C.sea)}>
        <circleGeometry args={[220, 48]} />
      </mesh>
      <mesh ref={foam} position={[0, -0.57, 0]} rotation-x={-Math.PI / 2} material={toon(C.foam)}>
        <ringGeometry args={[31.6, 32.6, 64]} />
      </mesh>
      <mesh position={[0, -1.52, 0]} material={toon(C.sand)} receiveShadow>
        <cylinderGeometry args={[31.8, 32.4, 3, 64]} />
      </mesh>
      <mesh position={[0, -1.0, 0]} material={toon(C.grass)} receiveShadow>
        <cylinderGeometry args={[29.4, 29.4, 2, 64]} />
      </mesh>
      {/* paths */}
      <mesh position={[0, 0.006, 4]} rotation-x={-Math.PI / 2} material={toon(C.path)} receiveShadow>
        <circleGeometry args={[3.4, 28]} />
      </mesh>
      <mesh position={[16.8, 0.008, ROAD_Z]} rotation-x={-Math.PI / 2} material={toon(C.path)} receiveShadow>
        <planeGeometry args={[26, 2.2]} />
      </mesh>
      <mesh position={[0, 0.008, -2]} rotation-x={-Math.PI / 2} material={toon(C.path)} receiveShadow>
        <planeGeometry args={[1.8, 6]} />
      </mesh>
      <mesh position={[-9, 0.008, 1.6]} rotation-x={-Math.PI / 2} material={toon(C.path)} receiveShadow>
        <planeGeometry args={[14, 1.8]} />
      </mesh>
      <mesh position={[0, 0.008, 17]} rotation-x={-Math.PI / 2} material={toon(C.path)} receiveShadow>
        <planeGeometry args={[1.8, 24]} />
      </mesh>
      {/* road dashes */}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[4 + i * 2.2, 0.012, ROAD_Z]} rotation-x={-Math.PI / 2} material={toon(C.white)}>
          <planeGeometry args={[0.9, 0.12]} />
        </mesh>
      ))}
    </>
  )
}

export default function World(props: WorldProps) {
  const { game } = props
  const scene = useThree((s) => s.scene)
  const { colliders, trees } = useMemo(() => buildColliders(game.mobile), [game.mobile])
  const propsList = useMemo(() => buildProps(game.mobile), [game.mobile])
  const occluders = useMemo<THREE.Object3D[]>(() => [], [])
  const fx = useRef<Fx | null>(null)
  useEffect(() => {
    scene.background = new THREE.Color(C.sky)
    scene.fog = new THREE.Fog(C.sky, 45, 110)
  }, [scene])
  return (
    <>
      <hemisphereLight args={[C.white, C.grass, 1.1]} />
      <ambientLight intensity={0.35} />
      <Ground />
      <Trees trees={trees} occluders={occluders} />
      <Flowers count={props.low ? 30 : game.mobile ? 50 : 110} />
      <House occluders={occluders} />
      <Workshop occluders={occluders} robots={5} />
      {MILESTONES.map((m, i) => (
        <Milestone key={m.id} m={m} last={i === MILESTONES.length - 1} />
      ))}
      {CABINETS.map((c) => (
        <Cabinet key={c.id} c={c} occluders={occluders} />
      ))}
      <Billboard occluders={occluders} />
      <Mailbox />
      <Signpost />
      <RoadSign />
      <Shrine game={game} />
      {TITLES.map((t) => (
        <TitleSign key={t.id} t={t} />
      ))}
      {NPCS.map((n) => (
        <Npc key={n.id} n={n} game={game} />
      ))}
      <Dock />
      <Clouds count={props.low ? 4 : game.mobile ? 6 : 9} />
      <Gems game={game} fx={fx} onCollect={props.onCollect} low={props.low} />
      <Props props={propsList} colliders={colliders} />
      <Puffs fx={fx} count={game.mobile ? 18 : 30} />
      <Player {...props} colliders={colliders} props={propsList} fx={fx} occluders={occluders} />
    </>
  )
}

// ── Title signs, the skills shrine and the islanders ───────────────
/** Camera-facing title board, readable from across the island. */
function TitleSign({ t }: { t: (typeof TITLES)[number] }) {
  const tex = useSign(
    [
      { text: t.title, size: 86 },
      { text: t.sub, size: 48, color: "#4a4d66" },
    ],
    640,
    240,
    t.color,
  )
  const ref = useRef<THREE.Sprite>(null)
  const mat = useRef<THREE.SpriteMaterial>(null)
  useFrame((s) => {
    if (!ref.current) return
    ref.current.position.y = t.y + Math.sin(s.clock.elapsedTime * 1.4 + t.x) * 0.08
    // fade out when the camera gets close, so a sign never fills the screen
    const d = s.camera.position.distanceTo(ref.current.position)
    if (mat.current) mat.current.opacity = clamp((d - 7.5) / 4, 0, 1)
    ref.current.visible = d > 7.5
  })
  return (
    <sprite ref={ref} position={[t.x, t.y, t.z]} scale={[3.6, 1.35, 1]}>
      <spriteMaterial ref={mat} map={tex} toneMapped={false} depthWrite={false} transparent />
    </sprite>
  )
}

function RoadSign() {
  return (
    <group position={[ROAD_SIGN.x, 0, ROAD_SIGN.z]}>
      <mesh position={[0, 1.4, 0]} material={toon(C.wood)} castShadow>
        <boxGeometry args={[0.16, 2.8, 0.16]} />
      </mesh>
      <mesh position={[0, 0.1, 0]} material={toon(C.woodDark)}>
        <boxGeometry args={[0.5, 0.2, 0.5]} />
      </mesh>
    </group>
  )
}

function Shrine({ game }: { game: Game }) {
  const big = useRef<THREE.Group>(null)
  const ring = useRef<(THREE.Mesh | null)[]>([])
  useFrame((s) => {
    const t = s.clock.elapsedTime
    if (big.current) {
      big.current.rotation.y = t * 0.9
      big.current.position.y = 1.75 + Math.sin(t * 1.8) * 0.12
    }
    ring.current.forEach((m, i) => {
      if (!m) return
      const got = game.collected.size > i
      m.visible = got
      const a = t * 0.8 + (i / SKILLS.length) * Math.PI * 2
      m.position.set(Math.cos(a) * 1.05, 1.15 + Math.sin(t * 2 + i) * 0.06, Math.sin(a) * 1.05)
      m.rotation.y = t * 2
    })
  })
  return (
    <group position={[SHRINE.x, 0, SHRINE.z]}>
      <mesh position={[0, 0.25, 0]} material={toon(C.stone)} castShadow receiveShadow>
        <cylinderGeometry args={[0.95, 1.1, 0.5, 8]} />
      </mesh>
      <mesh position={[0, 0.68, 0]} material={toon(C.cream)} castShadow>
        <cylinderGeometry args={[0.5, 0.65, 0.4, 8]} />
      </mesh>
      <group ref={big}>
        <mesh material={toon(C.plum)} castShadow>
          <octahedronGeometry args={[0.55, 0]} />
        </mesh>
        <mesh scale={0.5} material={toon(C.white)}>
          <octahedronGeometry args={[0.55, 0]} />
        </mesh>
      </group>
      {SKILLS.map((sk, i) => (
        <mesh key={sk.id} ref={(m) => { ring.current[i] = m }} material={toon(C.plum)}>
          <octahedronGeometry args={[0.13, 0]} />
        </mesh>
      ))}
    </group>
  )
}

type NpcDef = (typeof NPCS)[number]
function Npc({ n, game }: { n: NpcDef; game: Game }) {
  const root = useRef<THREE.Group>(null)
  const bubble = useRef<THREE.Sprite>(null)
  const mat = useRef<THREE.SpriteMaterial>(null)
  const lines = game.mobile && "mobileLines" in n && n.mobileLines ? n.mobileLines : n.lines
  const texes = useMemo(() => lines.map((l) => bubbleTexture(l)), [lines])
  useEffect(() => () => texes.forEach((t) => t.dispose()), [texes])
  const st = useRef({ line: -1, near: false })
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime
    const dx = game.pos.x - n.x, dz = game.pos.z - n.z
    const d = Math.hypot(dx, dz)
    const near = d < 7.5
    if (root.current) {
      root.current.position.y = Math.abs(Math.sin(t * (n.kind === "bot" ? 6 : 2.4))) * 0.06
      const face = near ? Math.atan2(dx, dz) : Math.sin(t * 0.5) * 0.8
      root.current.rotation.y = dampAngle(root.current.rotation.y, face, 5, Math.min(dt, 0.05))
    }
    if (bubble.current && mat.current) {
      bubble.current.visible = near
      const line = Math.floor(t / 3.2) % texes.length
      if (line !== st.current.line) {
        st.current.line = line
        mat.current.map = texes[line]
        mat.current.needsUpdate = true
      }
      bubble.current.position.y = (n.kind === "cat" ? 1.6 : 2.35) + Math.sin(t * 2) * 0.05
    }
  })
  const body = toon(n.color)
  return (
    <group position={[n.x, 0, n.z]}>
      <group ref={root}>
        {n.kind === "kid" ? (
          <>
            <mesh position={[0, 0.3, 0]} material={toon(C.ink)} castShadow>
              <boxGeometry args={[0.3, 0.36, 0.18]} />
            </mesh>
            <mesh position={[0, 0.66, 0]} material={body} castShadow>
              <capsuleGeometry args={[0.22, 0.18, 4, 10]} />
            </mesh>
            <mesh position={[0, 1.12, 0]} material={toon(C.skin)} castShadow>
              <sphereGeometry args={[0.26, 14, 10]} />
            </mesh>
            <mesh position={[0, 1.27, -0.03]} material={toon(C.woodDark)}>
              <sphereGeometry args={[0.27, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.3]} />
            </mesh>
            {[-0.09, 0.09].map((x) => (
              <mesh key={x} position={[x, 1.14, 0.23]} material={toon(C.ink)}>
                <sphereGeometry args={[0.035, 8, 6]} />
              </mesh>
            ))}
          </>
        ) : n.kind === "bot" ? (
          <>
            <mesh position={[0, 0.4, 0]} material={body} castShadow>
              <boxGeometry args={[0.6, 0.62, 0.5]} />
            </mesh>
            <mesh position={[0, 0.98, 0]} material={toon(C.white)} castShadow>
              <boxGeometry args={[0.5, 0.42, 0.44]} />
            </mesh>
            {[-0.1, 0.1].map((x) => (
              <mesh key={x} position={[x, 1.0, 0.225]} material={toon(C.ink)}>
                <boxGeometry args={[0.08, 0.08, 0.02]} />
              </mesh>
            ))}
            <mesh position={[0, 1.34, 0]} material={toon(C.ink)}>
              <cylinderGeometry args={[0.02, 0.02, 0.3, 6]} />
            </mesh>
            <mesh position={[0, 1.5, 0]} material={toon(C.coral)}>
              <sphereGeometry args={[0.07, 8, 6]} />
            </mesh>
          </>
        ) : (
          <>
            <mesh position={[0, 0.25, 0]} material={body} castShadow>
              <boxGeometry args={[0.36, 0.3, 0.6]} />
            </mesh>
            <mesh position={[0, 0.52, 0.3]} material={body} castShadow>
              <boxGeometry args={[0.34, 0.3, 0.3]} />
            </mesh>
            {[-0.1, 0.1].map((x) => (
              <mesh key={x} position={[x, 0.72, 0.3]} material={body}>
                <coneGeometry args={[0.06, 0.14, 4]} />
              </mesh>
            ))}
            {[-0.08, 0.08].map((x) => (
              <mesh key={"e" + x} position={[x, 0.55, 0.455]} material={toon(C.ink)}>
                <sphereGeometry args={[0.03, 6, 4]} />
              </mesh>
            ))}
            <mesh position={[0, 0.5, -0.38]} rotation-x={-0.6} material={body}>
              <boxGeometry args={[0.07, 0.07, 0.4]} />
            </mesh>
          </>
        )}
      </group>
      <sprite ref={bubble} position={[0, 2.35, 0]} scale={[3.4, 1.05, 1]} visible={false}>
        <spriteMaterial ref={mat} map={texes[0]} toneMapped={false} depthWrite={false} />
      </sprite>
    </group>
  )
}
