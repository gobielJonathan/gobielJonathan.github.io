"use client"

import * as THREE from "three"
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState } from "react"
import { EXHIBITS, EXHIBIT_MAP, HALLS, HALL_ACCENT, HALL_H, HALL_W, STOPS, type Exhibit } from "./content"
import { beamTexture, cardTexture, glowTexture, labelTexture, signTexture } from "./textures"
import { clamp, damp, easeInOut, type Nav } from "./nav"

type SceneProps = {
  nav: Nav
  onSelect: (id: string) => void
  onStop: (i: number) => void
  onProgress: (p: number) => void
  onSignTap: () => void
}

const DEG = Math.PI / 180
const GOLD = new THREE.Color("#ffcf73")
const WALL = "#ebe5d9"

function useDisposable<T extends { dispose: () => void }>(factory: () => T, deps: unknown[] = []): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(factory, deps)
  useEffect(() => () => value.dispose(), [value])
  return value
}

// ── Camera ───────────────────────────────────────────────────────
function focusPose(ex: Exhibit, cam: THREE.PerspectiveCamera, nav: Nav, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  const [w, h] = ex.size
  const vfov = cam.fov * DEG
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * cam.aspect)
  const sidePanel = !nav.mobile
  const wEff = sidePanel ? w * 1.85 : w
  const hEff = nav.mobile ? h * 2.25 : h
  const d = Math.max((wEff * 0.62) / Math.tan(hfov / 2), (hEff * 0.62) / Math.tan(vfov / 2), 1.4)
  const nx = Math.sin(ex.rotY)
  const nz = Math.cos(ex.rotY)
  // viewer's right when facing the exhibit = forward × up, forward = -n
  const rx = -nz
  const rz = nx
  const shiftR = sidePanel ? -w * 0.45 : 0
  const shiftDown = nav.mobile ? h * 0.62 : 0
  outLook.set(ex.pos[0] + rx * shiftR, ex.pos[1] - shiftDown, ex.pos[2] + rz * shiftR)
  outPos.set(outLook.x + nx * d, outLook.y, outLook.z + nz * d)
  outPos.x = clamp(outPos.x, -HALL_W / 2 + 0.6, HALL_W / 2 - 0.6)
  outPos.y = clamp(outPos.y, 0.9, HALL_H - 0.8)
}

function CameraRig({ nav, onStop, onProgress }: Pick<SceneProps, "nav" | "onStop" | "onProgress">) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const curves = useMemo(
    () => ({
      pos: new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...s.pos)), false, "centripetal"),
      look: new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...s.look)), false, "centripetal"),
    }),
    [],
  )
  const v = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), fp: new THREE.Vector3(), fl: new THREE.Vector3() }), [])
  const lastStop = useRef(-1)
  const N = STOPS.length

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    nav.target = clamp(nav.target, 0, N - 1)
    const before = nav.p
    nav.p = damp(nav.p, nav.target, 2.1, dt)
    if (Math.abs(nav.p - nav.target) < 1e-4) nav.p = nav.target
    const speed = Math.abs(nav.p - before) / Math.max(dt, 1e-3)
    const t = nav.p / (N - 1)
    curves.pos.getPoint(t, v.p)
    curves.look.getPoint(t, v.l)
    // gentle footsteps while walking
    v.p.y += Math.sin(state.clock.elapsedTime * 7) * 0.03 * Math.min(1, speed * 1.5)

    nav.focusT = damp(nav.focusT, nav.focusId ? 1 : 0, 3.0, dt)
    const fid = nav.focusId ?? nav.lastFocusId
    if (fid && nav.focusT > 0.0005) {
      focusPose(EXHIBIT_MAP[fid], camera, nav, v.fp, v.fl)
      const e = easeInOut(nav.focusT)
      v.p.lerp(v.fp, e)
      v.l.lerp(v.fl, e)
    }
    camera.position.copy(v.p)
    camera.lookAt(v.l)

    if (!nav.dragging) {
      if (nav.focusId) {
        nav.yaw = damp(nav.yaw, 0, 3, dt)
        nav.pitch = damp(nav.pitch, 0, 3, dt)
      } else if (!nav.freeLook) {
        // guided mode: a hint of parallax from the mouse, springs back otherwise
        nav.yaw = damp(nav.yaw, -nav.mouseX * 0.12, 2, dt)
        nav.pitch = damp(nav.pitch, -nav.mouseY * 0.06, 2, dt)
      }
    }
    camera.rotateY(nav.yaw)
    camera.rotateX(nav.pitch)

    const fov = camera.aspect < 0.75 ? 74 : camera.aspect < 1.2 ? 66 : 58
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    const stop = Math.round(nav.p)
    if (stop !== lastStop.current) {
      lastStop.current = stop
      onStop(stop)
    }
    onProgress(nav.p)
  })
  return null
}

/** Drops pixel ratio once if the first seconds run slow (old phones). */
function AdaptiveQuality({ nav }: { nav: Nav }) {
  const setDpr = useThree((s) => s.setDpr)
  const acc = useRef({ t: 0, frames: 0, done: false })
  useFrame((_, dt) => {
    const a = acc.current
    if (a.done) return
    a.t += dt
    a.frames++
    if (a.t > 2.5) {
      a.done = true
      const fps = a.frames / a.t
      if (fps < 42) {
        setDpr(1)
        nav.lowPower = true
      }
    }
  })
  return null
}

// ── Architecture ─────────────────────────────────────────────────
function Architecture({ onSignTap }: { onSignTap: () => void }) {
  const wallMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: WALL, roughness: 0.92 }))
  const ceilMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: "#20222b", roughness: 1 }))
  const stoneMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: "#cfc6b4", roughness: 0.8 }))
  const trimMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: "#b08d57", roughness: 0.35, metalness: 0.7 }))
  const skyMat = useDisposable(() => new THREE.MeshBasicMaterial({ color: "#d8cbb0", toneMapped: false }))
  const floorMats = useMemo(
    () =>
      HALLS.map(
        (_, i) => new THREE.MeshStandardMaterial({ color: new THREE.Color(["#3b2c22", "#2f2a28", "#34291f", "#2b2732", "#33262a"][i]), roughness: 0.42, metalness: 0.05 }),
      ),
    [],
  )
  useEffect(() => () => floorMats.forEach((m) => m.dispose()), [floorMats])

  const facadeSign = useDisposable(() =>
    signTexture([
      { text: "JONATHAN GOBIEL", size: 150, spacing: 18 },
      { text: "PRODUCT ENGINEER · MUSEUM OF WORK", size: 54, font: "mono", spacing: 10, color: "#f4efe4" },
    ]),
  )
  const lintelSigns = useMemo(
    () =>
      STOPS.slice(1).map((s) =>
        signTexture(
          [
            { text: s.numeral, size: 90, color: s.accent },
            { text: s.label.toUpperCase(), size: 120, spacing: 14, color: "#2a2620" },
          ],
          2048,
          512,
        ),
      ),
    [],
  )
  useEffect(() => () => lintelSigns.forEach((t) => t.dispose()), [lintelSigns])
  const exitSign = useDisposable(() =>
    signTexture([{ text: "EXIT", size: 200, spacing: 30, color: "#ff6b7d" }, { text: "thank you for visiting", size: 70, font: "body", color: "#f4efe4" }], 1024, 512, "#14161f"),
  )

  const len = 132
  const zMid = -4 - len / 2
  const half = HALL_W / 2

  return (
    <group>
      {/* plaza + stars live in Exterior */}
      {/* floors per hall */}
      {HALLS.map((h, i) => (
        <mesh key={h.id} rotation-x={-Math.PI / 2} position={[0, 0, (h.z0 + h.z1) / 2]} material={floorMats[i]}>
          <planeGeometry args={[HALL_W, h.z0 - h.z1]} />
        </mesh>
      ))}
      {/* walls */}
      <mesh position={[-half, HALL_H / 2, zMid]} rotation-y={Math.PI / 2} material={wallMat}>
        <planeGeometry args={[len, HALL_H]} />
      </mesh>
      <mesh position={[half, HALL_H / 2, zMid]} rotation-y={-Math.PI / 2} material={wallMat}>
        <planeGeometry args={[len, HALL_H]} />
      </mesh>
      {/* ceiling + skylight strips */}
      <mesh position={[0, HALL_H, zMid]} rotation-x={Math.PI / 2} material={ceilMat}>
        <planeGeometry args={[HALL_W, len]} />
      </mesh>
      {HALLS.map((h) => (
        <mesh key={"sky" + h.id} position={[0, HALL_H - 0.02, (h.z0 + h.z1) / 2]} rotation-x={Math.PI / 2} material={skyMat}>
          <planeGeometry args={[0.9, (h.z0 - h.z1) * 0.6]} />
        </mesh>
      ))}
      {/* wainscot trim per hall in the hall's accent */}
      {HALLS.map((h) => (
        <group key={"trim" + h.id}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * (half - 0.03), 0.18, (h.z0 + h.z1) / 2]}>
              <boxGeometry args={[0.06, 0.36, h.z0 - h.z1]} />
              <meshStandardMaterial color={HALL_ACCENT[h.id]} roughness={0.6} emissive={HALL_ACCENT[h.id]} emissiveIntensity={0.25} />
            </mesh>
          ))}
        </group>
      ))}
      {/* arches between halls, with a lintel sign facing the visitor */}
      {HALLS.slice(1).map((h, i) => (
        <group key={"arch" + h.id} position={[0, 0, h.z0]}>
          <mesh position={[-(half + 3) / 2, HALL_H / 2, 0]} material={wallMat}>
            <boxGeometry args={[half - 3, HALL_H, 0.6]} />
          </mesh>
          <mesh position={[(half + 3) / 2, HALL_H / 2, 0]} material={wallMat}>
            <boxGeometry args={[half - 3, HALL_H, 0.6]} />
          </mesh>
          <mesh position={[0, 5 + (HALL_H - 5) / 2, 0]} material={wallMat}>
            <boxGeometry args={[6, HALL_H - 5, 0.6]} />
          </mesh>
          <mesh position={[0, 5.02, 0]} material={trimMat}>
            <boxGeometry args={[6.2, 0.08, 0.7]} />
          </mesh>
          <mesh position={[0, 5.95, 0.32]}>
            <planeGeometry args={[4.4, 1.1]} />
            <meshBasicMaterial map={lintelSigns[i + 1]} transparent toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* back wall + exit */}
      <mesh position={[0, HALL_H / 2, -136]} material={wallMat}>
        <planeGeometry args={[HALL_W, HALL_H]} />
      </mesh>
      <mesh position={[0, 5.4, -135.9]}>
        <planeGeometry args={[2.4, 1.2]} />
        <meshBasicMaterial map={exitSign} toneMapped={false} />
      </mesh>

      {/* facade */}
      <group position={[0, 0, -4]}>
        <mesh position={[10, 5, 0]} material={stoneMat}>
          <boxGeometry args={[16, 10, 0.6]} />
        </mesh>
        <mesh position={[-10, 5, 0]} material={stoneMat}>
          <boxGeometry args={[16, 10, 0.6]} />
        </mesh>
        <mesh position={[0, 7.25, 0]} material={stoneMat}>
          <boxGeometry args={[4, 5.5, 0.6]} />
        </mesh>
        {/* entablature + pediment */}
        <mesh position={[0, 8.4, 2.6]} material={stoneMat}>
          <boxGeometry args={[16, 1.6, 1.4]} />
        </mesh>
        <mesh position={[0, 8.4, 3.31]} onClick={(e) => (e.stopPropagation(), onSignTap())}>
          <planeGeometry args={[13, 1.6]} />
          <meshBasicMaterial map={facadeSign} transparent toneMapped={false} />
        </mesh>
        <mesh position={[0, 10.15, 2.6]} rotation-x={-Math.PI / 2} scale={[8.6, 1, 1.9]} material={stoneMat}>
          <cylinderGeometry args={[1, 1, 1.3, 3, 1]} />
        </mesh>
        {/* columns */}
        {[-7, -4.6, -2.4, 2.4, 4.6, 7].map((x) => (
          <group key={x} position={[x, 0, 2.6]}>
            <mesh position={[0, 3.9, 0]} material={stoneMat}>
              <cylinderGeometry args={[0.36, 0.42, 7.2, 14]} />
            </mesh>
            <mesh position={[0, 7.55, 0]} material={stoneMat}>
              <boxGeometry args={[1.0, 0.3, 1.0]} />
            </mesh>
          </group>
        ))}
        {/* steps */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, -0.1 + i * 0.12, 4.6 - i * 0.6]} material={stoneMat}>
            <boxGeometry args={[17 - i * 0.6, 0.2 + i * 0.24, 1.2]} />
          </mesh>
        ))}
        <mesh position={[0, 0.3, 2.6]} material={stoneMat}>
          <boxGeometry args={[16.4, 0.6, 2.6]} />
        </mesh>
      </group>
    </group>
  )
}

function Exterior({ count }: { count: number }) {
  const ground = useDisposable(() => new THREE.MeshStandardMaterial({ color: "#1c2232", roughness: 0.95 }))
  const stars = useDisposable(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const th = Math.random() * Math.PI - Math.PI / 2
      const ph = Math.random() * 0.45 + 0.08
      const r = 120
      pos[i * 3] = Math.sin(th) * Math.cos(ph) * r
      pos[i * 3 + 1] = Math.sin(ph) * r
      pos[i * 3 + 2] = 20 - Math.cos(th) * Math.cos(ph) * r
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3))
    return g
  }, [count])
  const lampMat = useDisposable(() => new THREE.MeshBasicMaterial({ color: "#ffe2a8", toneMapped: false }))
  const poleMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: "#222630", roughness: 0.5, metalness: 0.6 }))
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, 20]} material={ground}>
        <planeGeometry args={[160, 50]} />
      </mesh>
      <points geometry={stars}>
        <pointsMaterial color="#cfd8ff" size={0.6} sizeAttenuation transparent opacity={0.85} fog={false} map={glowTexture()} depthWrite={false} />
      </points>
      <mesh position={[-34, 26, -60]}>
        <circleGeometry args={[3.2, 24]} />
        <meshBasicMaterial color="#f3ecd6" fog={false} toneMapped={false} />
      </mesh>
      {[-9.5, 9.5].map((x) => (
        <group key={x} position={[x, 0, 8]}>
          <mesh position={[0, 1.6, 0]} material={poleMat}>
            <cylinderGeometry args={[0.06, 0.09, 3.2, 8]} />
          </mesh>
          <mesh position={[0, 3.35, 0]} material={lampMat}>
            <sphereGeometry args={[0.22, 12, 8]} />
          </mesh>
          <sprite position={[0, 3.35, 0]} scale={[2.4, 2.4, 1]}>
            <spriteMaterial map={glowTexture()} color="#ffcf88" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
      ))}
    </group>
  )
}

// ── Light, beams, dust ───────────────────────────────────────────
type Beam = { x: number; z: number; y: number; r: number; color: string }
const BEAMS: Beam[] = EXHIBITS.filter((e) => e.kind === "frame" && !e.id.startsWith("archive-")).map((e) => ({
  x: e.pos[0] + Math.sin(e.rotY) * 1.1,
  z: e.pos[2],
  y: e.pos[1],
  r: Math.max(e.size[0], e.size[1]) * 0.55,
  color: "#ffe7c2",
}))
BEAMS.push({ x: 5.8, z: -71.5, y: 2.4, r: 3.4, color: "#ffe7c2" })

function Beams({ nav }: { nav: Nav }) {
  const geom = useDisposable(() => new THREE.CylinderGeometry(0.12, 1, HALL_H, 20, 1, true))
  const mat = useDisposable(
    () =>
      new THREE.MeshBasicMaterial({
        map: beamTexture(),
        color: "#ffe7c2",
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
  )
  const poolMat = useDisposable(
    () => new THREE.MeshBasicMaterial({ map: glowTexture(), color: "#ffdcaa", transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  )
  const base = useMemo(() => new THREE.Color("#ffe7c2"), [])
  useFrame((_, dt) => {
    const target = nav.gold ? GOLD : base
    mat.color.lerp(target, 1 - Math.exp(-dt * 2))
    poolMat.color.lerp(target, 1 - Math.exp(-dt * 2))
  })
  return (
    <group>
      {BEAMS.map((b, i) => (
        <group key={i}>
          <mesh geometry={geom} material={mat} position={[b.x, HALL_H / 2, b.z]} scale={[b.r, 1, b.r]} />
          <mesh material={poolMat} position={[b.x, 0.015, b.z]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[b.r * 2.6, b.r * 2.6]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Dust({ count, nav }: { count: number; nav: Nav }) {
  const data = useMemo(() => {
    const base = new Float32Array(count * 3)
    const phase = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const b = BEAMS[i % BEAMS.length]
      const h = Math.random()
      const rr = (0.12 + (b.r - 0.12) * (1 - h)) * Math.sqrt(Math.random())
      const a = Math.random() * Math.PI * 2
      base[i * 3] = b.x + Math.cos(a) * rr
      base[i * 3 + 1] = h * HALL_H
      base[i * 3 + 2] = b.z + Math.sin(a) * rr
      phase[i] = Math.random() * 100
    }
    return { base, phase }
  }, [count])
  const geom = useDisposable(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(data.base), 3))
    return g
  }, [data])
  const mat = useDisposable(
    () =>
      new THREE.PointsMaterial({
        color: "#fff1d6",
        size: 0.045,
        map: glowTexture(),
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
        toneMapped: false,
      }),
  )
  const base = useMemo(() => new THREE.Color("#fff1d6"), [])
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const arr = (geom.attributes.position as THREE.BufferAttribute).array as Float32Array
    const { base: b, phase } = data
    for (let i = 0; i < count; i++) {
      const ph = phase[i]
      arr[i * 3] = b[i * 3] + Math.sin(t * 0.21 + ph) * 0.12
      arr[i * 3 + 1] = b[i * 3 + 1] + Math.sin(t * 0.13 + ph * 1.7) * 0.25
      arr[i * 3 + 2] = b[i * 3 + 2] + Math.cos(t * 0.17 + ph * 0.6) * 0.12
    }
    geom.attributes.position.needsUpdate = true
    mat.color.lerp(nav.gold ? GOLD : base, 1 - Math.exp(-dt * 2))
    mat.size = nav.gold ? 0.07 : 0.045
  })
  return <points geometry={geom} material={mat} frustumCulled={false} />
}

function Lights({ nav }: { nav: Nav }) {
  const hallLights = useRef<(THREE.PointLight | null)[]>([])
  const warm = useMemo(() => new THREE.Color("#ffe3bf"), [])
  useFrame((_, dt) => {
    for (const l of hallLights.current) if (l) l.color.lerp(nav.gold ? GOLD : warm, 1 - Math.exp(-dt * 2))
  })
  return (
    <>
      <hemisphereLight args={["#aebfff", "#3a2a1e", 0.55]} />
      <ambientLight intensity={0.18} />
      <directionalLight position={[-20, 30, 30]} intensity={0.55} color="#b9c6ff" />
      <pointLight position={[0, 4, 3]} intensity={30} distance={22} decay={1.4} color="#ffd59a" />
      {HALLS.map((h, i) => (
        <pointLight
          key={h.id}
          ref={(el) => {
            hallLights.current[i] = el
          }}
          position={[0, 5.6, (h.z0 + h.z1) / 2]}
          intensity={46}
          distance={30}
          decay={1.25}
          color="#ffe3bf"
        />
      ))}
    </>
  )
}

// ── Exhibits ─────────────────────────────────────────────────────
function useHover(ex: Exhibit, nav: Nav, onSelect: (id: string) => void) {
  return useMemo(
    () => ({
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        nav.hovered = ex.id
        document.body.style.cursor = "pointer"
      },
      onPointerOut: () => {
        if (nav.hovered === ex.id) nav.hovered = null
        document.body.style.cursor = ""
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        if (e.delta > 8) return
        onSelect(ex.id)
      },
    }),
    [ex, nav, onSelect],
  )
}

function useImageTexture(src?: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    if (!src) return
    let alive = true
    let loaded: THREE.Texture | null = null
    new THREE.TextureLoader().load(src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      loaded = t
      if (alive) setTex(t)
      else t.dispose()
    })
    return () => {
      alive = false
      loaded?.dispose()
    }
  }, [src])
  return tex
}

/** Hover glow + click pulse, shared by all exhibit kinds. */
function useLiveliness(ex: Exhibit, nav: Nav, group: React.RefObject<THREE.Group | null>, glow: React.RefObject<THREE.Material | null>, base = 0.12) {
  const s = useRef({ hover: 0, pulse: 0 })
  useFrame((_, dt) => {
    const on = nav.hovered === ex.id || nav.focusId === ex.id
    s.current.hover = damp(s.current.hover, on ? 1 : 0, 8, dt)
    const p0 = nav.pulse[ex.id]
    if (p0) {
      s.current.pulse = 1
      delete nav.pulse[ex.id]
    }
    s.current.pulse = Math.max(0, s.current.pulse - dt * 2.2)
    const bump = Math.sin(s.current.pulse * Math.PI) * 0.06
    group.current?.scale.setScalar(1 + s.current.hover * 0.035 + bump)
    if (glow.current) (glow.current as THREE.MeshBasicMaterial).opacity = base + s.current.hover * 0.75 + bump * 4
  })
}

function FrameExhibit({ ex, nav, onSelect }: { ex: Exhibit; nav: Nav; onSelect: (id: string) => void }) {
  const [w, h] = ex.size
  const image = useImageTexture(ex.image)
  const isImage = !!ex.image
  const card = useDisposable(
    () =>
      cardTexture({
        aspect: w / h,
        kicker: ex.kicker,
        title: ex.title,
        subtitle: ex.subtitle,
        period: ex.period,
        lines: ex.cardLines ?? ex.bullets ?? ex.body,
        bullets: !ex.cardLines && !!ex.bullets,
        tags: ex.tags,
        accent: ex.accent,
        dark: ex.hall === "contact",
        highlight: ex.highlight,
      }),
    [ex],
  )
  const caption = useDisposable(
    () => cardTexture({ aspect: 1.9, kicker: ex.kicker, title: ex.title, subtitle: ex.subtitle, accent: ex.accent }),
    [ex],
  )
  const group = useRef<THREE.Group>(null)
  const glow = useRef<THREE.MeshBasicMaterial>(null)
  useLiveliness(ex, nav, group, glow, 0.1)
  const handlers = useHover(ex, nav, onSelect)
  const frameColor = ex.hall === "experience" ? "#15161b" : ex.highlight ? "#c9a25a" : "#b08d57"
  return (
    <group position={ex.pos} rotation-y={ex.rotY}>
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[w + 1.6, h + 1.6]} />
        <meshBasicMaterial ref={glow} map={glowTexture()} color={ex.accent} transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={group}>
        <mesh {...handlers} position={[0, 0, 0.05]}>
          <boxGeometry args={[w + 0.18, h + 0.18, 0.08]} />
          <meshStandardMaterial color={frameColor} roughness={0.38} metalness={ex.hall === "experience" ? 0.2 : 0.75} />
        </mesh>
        <mesh position={[0, 0, 0.095]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={isImage ? image ?? card : card} toneMapped={false} color={isImage && !image ? "#d8d2c4" : "#ffffff"} />
        </mesh>
      </group>
      {isImage ? (
        <group position={[0, -h / 2 - 0.75, 0.05]}>
          <mesh>
            <boxGeometry args={[1.5, 0.79, 0.04]} />
            <meshStandardMaterial color="#2a2a30" />
          </mesh>
          <mesh position={[0, 0, 0.022]} {...handlers}>
            <planeGeometry args={[1.45, 0.76]} />
            <meshBasicMaterial map={caption} toneMapped={false} />
          </mesh>
        </group>
      ) : null}
    </group>
  )
}

function CrystalExhibit({ ex, nav, onSelect, index }: { ex: Exhibit; nav: Nav; onSelect: (id: string) => void; index: number }) {
  const label = useDisposable(() => labelTexture(ex.title, "#f4efe4", 56).texture, [ex])
  const aspect = useMemo(() => {
    const img = label.image as HTMLCanvasElement
    return img.width / img.height
  }, [label])
  const group = useRef<THREE.Group>(null)
  const gem = useRef<THREE.Mesh>(null)
  const glow = useRef<THREE.SpriteMaterial>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  useLiveliness(ex, nav, group, glow, 0.25)
  const handlers = useHover(ex, nav, onSelect)
  const geomKind = index % 3
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    if (gem.current) {
      gem.current.rotation.y += dt * (0.4 + (nav.hovered === ex.id ? 1.6 : 0))
      gem.current.rotation.x = Math.sin(t * 0.5 + index) * 0.3
      gem.current.position.y = 0.55 + Math.sin(t * 1.2 + index) * 0.08
    }
    if (mat.current) mat.current.emissiveIntensity = damp(mat.current.emissiveIntensity, nav.hovered === ex.id || nav.focusId === ex.id ? 1.4 : 0.45, 6, dt)
  })
  return (
    <group position={[ex.pos[0], 0, ex.pos[2]]}>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.42, 0.5, 1.1, 8]} />
        <meshStandardMaterial color="#e8e1d4" roughness={0.6} />
      </mesh>
      <group ref={group} position={[0, 1.1, 0]}>
        <mesh ref={gem} {...handlers}>
          {geomKind === 0 ? <icosahedronGeometry args={[0.38, 0]} /> : geomKind === 1 ? <octahedronGeometry args={[0.42, 0]} /> : <dodecahedronGeometry args={[0.36, 0]} />}
          <meshStandardMaterial ref={mat} color={ex.accent} emissive={ex.accent} emissiveIntensity={0.45} roughness={0.25} metalness={0.3} flatShading />
        </mesh>
        <sprite position={[0, 0.55, 0]} scale={[1.9, 1.9, 1]}>
          <spriteMaterial ref={glow} map={glowTexture()} color={ex.accent} transparent opacity={0.25} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </group>
      <sprite position={[0, 2.45, 0]} scale={[0.34 * aspect, 0.34, 1]}>
        <spriteMaterial map={label} transparent depthWrite={false} />
      </sprite>
    </group>
  )
}

function LoopExhibit({ ex, nav, onSelect }: { ex: Exhibit; nav: Nav; onSelect: (id: string) => void }) {
  const group = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const glow = useRef<THREE.SpriteMaterial>(null)
  useLiveliness(ex, nav, group, glow, 0.3)
  const handlers = useHover(ex, nav, onSelect)
  const nodes = 6
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.z -= dt * (nav.hovered === ex.id ? 0.9 : 0.3)
  })
  return (
    <group position={ex.pos} rotation-y={ex.rotY}>
      <mesh position={[0, -ex.pos[1] + 0.35, 0]}>
        <cylinderGeometry args={[1.1, 1.25, 0.7, 10]} />
        <meshStandardMaterial color="#e8e1d4" roughness={0.6} />
      </mesh>
      <group ref={group}>
        <group ref={spin}>
          <mesh {...handlers}>
            <torusGeometry args={[1.2, 0.07, 10, 48]} />
            <meshStandardMaterial color="#d9b26f" emissive="#d9b26f" emissiveIntensity={0.5} metalness={0.8} roughness={0.25} />
          </mesh>
          {Array.from({ length: nodes }, (_, i) => {
            const a = (i / nodes) * Math.PI * 2
            const human = i === 4
            return (
              <mesh key={i} position={[Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0]} {...handlers}>
                <sphereGeometry args={[human ? 0.2 : 0.14, 14, 10]} />
                <meshStandardMaterial color={human ? "#f7768e" : "#7aa2f7"} emissive={human ? "#f7768e" : "#7aa2f7"} emissiveIntensity={0.9} />
              </mesh>
            )
          })}
        </group>
        <sprite scale={[3.6, 3.6, 1]}>
          <spriteMaterial ref={glow} map={glowTexture()} color="#ffcf88" transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </group>
    </group>
  )
}

function DuckExhibit({ ex, nav, onSelect }: { ex: Exhibit; nav: Nav; onSelect: (id: string) => void }) {
  const group = useRef<THREE.Group>(null)
  const glow = useRef<THREE.SpriteMaterial>(null)
  useLiveliness(ex, nav, group, glow, 0.0)
  const handlers = useHover(ex, nav, onSelect)
  const duck = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (duck.current) duck.current.rotation.z = Math.sin(state.clock.elapsedTime * 2.2) * 0.06
  })
  return (
    <group position={[ex.pos[0], 0, ex.pos[2]]} rotation-y={ex.rotY}>
      {/* bench */}
      <mesh position={[-0.55, 0.45, 0]}>
        <boxGeometry args={[2.2, 0.08, 0.6]} />
        <meshStandardMaterial color="#5b4636" roughness={0.6} />
      </mesh>
      {[-0.95, 0.95].map((x) => (
        <mesh key={x} position={[x - 0.55, 0.22, 0]}>
          <boxGeometry args={[0.08, 0.44, 0.5]} />
          <meshStandardMaterial color="#2c2c33" />
        </mesh>
      ))}
      <group ref={group} position={[0, 0.5, 0]}>
        <group ref={duck} {...handlers}>
          <mesh position={[0, 0.12, 0]} scale={[1.25, 0.9, 1]}>
            <sphereGeometry args={[0.14, 12, 10]} />
            <meshStandardMaterial color="#ffd43b" roughness={0.4} />
          </mesh>
          <mesh position={[0.1, 0.3, 0]}>
            <sphereGeometry args={[0.09, 12, 10]} />
            <meshStandardMaterial color="#ffd43b" roughness={0.4} />
          </mesh>
          <mesh position={[0.2, 0.29, 0]} rotation-z={-Math.PI / 2}>
            <coneGeometry args={[0.04, 0.09, 8]} />
            <meshStandardMaterial color="#ff8c1a" />
          </mesh>
          {/* bigger invisible hit box: ducks are small */}
          <mesh position={[0.05, 0.2, 0]} visible={false}>
            <boxGeometry args={[0.6, 0.6, 0.6]} />
          </mesh>
        </group>
        <sprite position={[0.05, 0.2, 0]} scale={[1.2, 1.2, 1]}>
          <spriteMaterial ref={glow} map={glowTexture()} color="#ffd166" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </group>
    </group>
  )
}

function DoorExhibit({ ex, nav, onSelect }: { ex: Exhibit; nav: Nav; onSelect: (id: string) => void }) {
  const group = useRef<THREE.Group>(null)
  const glow = useRef<THREE.MeshBasicMaterial>(null)
  useLiveliness(ex, nav, group, glow, 0.25)
  const handlers = useHover(ex, nav, onSelect)
  return (
    <group position={[0, 0, ex.pos[2]]}>
      <mesh position={[0, 2.2, 0.03]}>
        <planeGeometry args={[6, 6.4]} />
        <meshBasicMaterial ref={glow} map={glowTexture()} color="#ffd9a0" transparent opacity={0.25} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={group} position={[0, 2.2, 0]}>
        <mesh position={[0, 0, 0.06]} {...handlers}>
          <planeGeometry args={[2.8, 4.4]} />
          <meshBasicMaterial color="#fff0d2" toneMapped={false} />
        </mesh>
        {[-1.5, 1.5].map((x) => (
          <mesh key={x} position={[x, 0, 0.1]}>
            <boxGeometry args={[0.2, 4.6, 0.2]} />
            <meshStandardMaterial color="#b08d57" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 2.3, 0.1]}>
          <boxGeometry args={[3.2, 0.2, 0.2]} />
          <meshStandardMaterial color="#b08d57" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
    </group>
  )
}

function Exhibits({ nav, onSelect }: { nav: Nav; onSelect: (id: string) => void }) {
  let crystal = 0
  return (
    <>
      {EXHIBITS.map((ex) => {
        switch (ex.kind) {
          case "frame":
            return <FrameExhibit key={ex.id} ex={ex} nav={nav} onSelect={onSelect} />
          case "crystal":
            return <CrystalExhibit key={ex.id} ex={ex} nav={nav} onSelect={onSelect} index={crystal++} />
          case "loop":
            return <LoopExhibit key={ex.id} ex={ex} nav={nav} onSelect={onSelect} />
          case "duck":
            return <DuckExhibit key={ex.id} ex={ex} nav={nav} onSelect={onSelect} />
          case "door":
            return <DoorExhibit key={ex.id} ex={ex} nav={nav} onSelect={onSelect} />
          default:
            return null
        }
      })}
      {/* experience timeline on the floor */}
      <mesh position={[0, 0.012, -44]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.08, 26]} />
        <meshBasicMaterial color="#7aa2f7" toneMapped={false} transparent opacity={0.85} />
      </mesh>
      {EXHIBITS.filter((e) => e.hall === "experience").map((e) => (
        <mesh key={"dot" + e.id} position={[0, 0.014, e.pos[2]]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[e.highlight ? 0.22 : 0.15, 20]} />
          <meshBasicMaterial color={e.highlight ? "#d9b26f" : "#7aa2f7"} toneMapped={false} />
        </mesh>
      ))}
    </>
  )
}

export default function MuseumScene({ nav, onSelect, onStop, onProgress, onSignTap }: SceneProps) {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    scene.background = new THREE.Color("#0a0e19")
    scene.fog = new THREE.Fog("#0a0e19", 26, 78)
  }, [scene])
  return (
    <>
      <CameraRig nav={nav} onStop={onStop} onProgress={onProgress} />
      <AdaptiveQuality nav={nav} />
      <Lights nav={nav} />
      <Exterior count={nav.mobile ? 220 : 420} />
      <Architecture onSignTap={onSignTap} />
      <Beams nav={nav} />
      <Dust count={nav.mobile ? 260 : 620} nav={nav} />
      <Exhibits nav={nav} onSelect={onSelect} />
    </>
  )
}
