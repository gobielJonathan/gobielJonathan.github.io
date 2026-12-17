"use client"

import * as THREE from "three"
import { Canvas } from "@react-three/fiber"
import { createPortal } from "react-dom"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import World from "./world"
import { SKILLS, SKILLS_CARD, SPOTS, type Card } from "./data"
import { createGame } from "./state"
import { gameFont } from "./font"
import { setFontFamily } from "./textures"
import { Sfx } from "./sfx"

type Props = { onExit: () => void }

export default function IslandGame({ onExit }: Props) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => {
    const el = document.createElement("div")
    el.id = "island-root"
    document.body.appendChild(el)
    setHost(el)
    return () => el.remove()
  }, [])
  if (!host) return null
  return createPortal(<GameApp onExit={onExit} />, host)
}

const GAME_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"])

function GameApp({ onExit }: Props) {
  const mobile = useMemo(() => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768, [])
  const game = useMemo(() => createGame(mobile), [mobile])
  const sfx = useMemo(() => new Sfx(), [])
  const rootRef = useRef<HTMLDivElement>(null)
  const promptRef = useRef<HTMLButtonElement>(null)
  const [fontsReady, setFontsReady] = useState(false)
  const [near, setNear] = useState<string | null>(null)
  const [card, setCard] = useState<Card | null>(null)
  const [count, setCount] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const [hint, setHint] = useState(true)
  const [sound, setSound] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => () => sfx.dispose(), [sfx])

  // painted signs need the game font before their canvases are drawn
  useEffect(() => {
    const fam = gameFont.style.fontFamily
    setFontFamily(fam)
    Promise.all([document.fonts.load("700 64px " + fam), document.fonts.load("600 40px " + fam)])
      .catch(() => null)
      .finally(() => setFontsReady(true))
  }, [])

  const showToast = useCallback((m: string) => {
    setToast(m)
    window.setTimeout(() => setToast((t) => (t === m ? null : t)), 2200)
  }, [])

  const openCard = useCallback(
    (c: Card, id?: string) => {
      game.cardOpen = true
      game.input.joy.x = 0
      game.input.joy.y = 0
      setCard(c)
      if (id === "duck") sfx.quack()
      else sfx.open()
    },
    [game, sfx],
  )
  const closeCard = useCallback(() => {
    game.cardOpen = false
    setCard(null)
  }, [game])

  const interact = useCallback(() => {
    if (game.cardOpen) return closeCard()
    const s = SPOTS.find((x) => x.id === game.near)
    if (s) openCard(s.card, s.id)
  }, [game, openCard, closeCard])

  const onCollect = useCallback(
    (id: string) => {
      const sk = SKILLS.find((s) => s.id === id)
      const n = game.collected.size
      setCount(n)
      if (n === SKILLS.length) {
        sfx.fanfare()
        showToast("All skills collected!")
        window.setTimeout(() => openCard(SKILLS_CARD(game.collected)), 700)
      } else {
        sfx.pickup()
        showToast("+ " + (sk?.name ?? "skill"))
      }
    },
    [game, sfx, showToast, openCard],
  )

  const placePrompt = useCallback((x: number, y: number, visible: boolean) => {
    const el = promptRef.current
    if (!el) return
    el.style.opacity = visible ? "1" : "0"
    el.style.pointerEvents = visible ? "auto" : "none"
    if (visible) el.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px) translate(-50%,-100%)"
  }, [])

  // keyboard + mouse drag to orbit the camera
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return
      if (GAME_KEYS.has(e.code)) {
        game.input.keys.add(e.code)
        if (!e.code.startsWith("Shift")) setHint(false)
        if (e.code.startsWith("Arrow")) e.preventDefault()
      } else if (e.code === "Space") {
        e.preventDefault()
        if (!e.repeat) game.input.jump = true
        setHint(false)
      } else if (e.code === "KeyE" || e.code === "Enter") {
        if (!e.repeat && (game.near || game.cardOpen)) {
          e.preventDefault()
          interact()
        }
      } else if (e.code === "Escape") closeCard()
    }
    const up = (e: KeyboardEvent) => game.input.keys.delete(e.code)
    const blur = () => game.input.keys.clear()
    const el = rootRef.current!
    let drag: { x: number; yaw: number } | null = null
    const pd = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || (e.target as HTMLElement).closest("[data-ui]")) return
      drag = { x: e.clientX, yaw: game.camYaw }
    }
    const pm = (e: PointerEvent) => {
      if (drag) game.camYaw = drag.yaw - (e.clientX - drag.x) * 0.006
    }
    const pu = () => (drag = null)
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()
    }
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    window.addEventListener("blur", blur)
    el.addEventListener("pointerdown", pd)
    window.addEventListener("pointermove", pm)
    window.addEventListener("pointerup", pu)
    el.addEventListener("wheel", wheel, { passive: false })
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
      window.removeEventListener("blur", blur)
      el.removeEventListener("pointerdown", pd)
      window.removeEventListener("pointermove", pm)
      window.removeEventListener("pointerup", pu)
      el.removeEventListener("wheel", wheel)
    }
  }, [game, interact, closeCard])

  const toggleSound = async () => {
    const on = !sound
    setSound(on)
    try {
      await sfx.enable(on)
    } catch {
      setSound(false)
    }
  }

  const glFactory = useCallback(
    async (defaults: { canvas: unknown }) => {
      const canvas = defaults.canvas as HTMLCanvasElement
      const gpu = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu
      // WebGPU is opt-in (?webgpu); WebGL2 is the default.
      if (gpu && new URLSearchParams(window.location.search).has("webgpu")) {
        try {
          if (await gpu.requestAdapter()) {
            const { WebGPURenderer } = await import("three/webgpu")
            const r = new WebGPURenderer({ canvas, antialias: !mobile })
            await r.init()
            return r as unknown as THREE.WebGLRenderer
          }
        } catch (err) {
          console.info("[island] WebGPU unavailable, using WebGL2", err)
        }
      }
      return new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: "high-performance" })
    },
    [mobile],
  )

  const nearSpot = near ? SPOTS.find((s) => s.id === near) : null

  return (
    <div ref={rootRef} className={"island " + gameFont.className} style={{ touchAction: "none" }} data-lenis-prevent>
      {fontsReady ? (
        <Canvas
          gl={glFactory}
          flat
          shadows="basic"
          dpr={[1, mobile ? 1.5 : 1.75]}
          camera={{ fov: 42, near: 0.1, far: 200, position: [0, 8, 16] }}
          onCreated={() => window.setTimeout(() => setReady(true), 300)}
          aria-label="Gobiel Island, a small 3D game version of Jonathan Gobiel's portfolio"
        >
          <World game={game} onNear={setNear} onCollect={onCollect} placePrompt={placePrompt} onStep={() => sfx.step()} onJump={() => sfx.jump()} />
        </Canvas>
      ) : null}

      {/* HUD */}
      <div className="island-hud" data-ui>
        <div className="island-chip">
          <span className="island-dot" /> Gobiel Island
        </div>
        <div className="flex items-center gap-2">
          <button className="island-chip" onClick={() => openCard(SKILLS_CARD(game.collected))} aria-label="Skills collected">
            <span className="island-gem" aria-hidden /> {count}/{SKILLS.length}
          </button>
          <button className="island-chip" onClick={toggleSound} aria-pressed={sound} aria-label="Sound effects">
            {sound ? "♪ on" : "♪ off"}
          </button>
          <button className="island-chip" onClick={onExit}>
            Classic site
          </button>
        </div>
      </div>

      {/* world-space prompt */}
      <button ref={promptRef} className="island-prompt" data-ui data-prompt onClick={interact} style={{ opacity: 0 }}>
        <span className="island-key">{mobile ? "✋" : "E"}</span> {nearSpot?.verb ?? ""}
      </button>

      {/* first-run hint */}
      {hint && ready ? (
        <div className="island-hint" data-ui>
          <p className="island-hint-title">Welcome to Gobiel Island!</p>
          {mobile ? (
            <p>Drag the stick to walk · ✋ to interact · ⤒ to jump</p>
          ) : (
            <p>
              <span className="island-key">W</span>
              <span className="island-key">A</span>
              <span className="island-key">S</span>
              <span className="island-key">D</span> move · <span className="island-key">Shift</span> run · <span className="island-key">Space</span> jump · <span className="island-key">E</span> interact
            </p>
          )}
          <div className="mt-3 flex justify-center gap-2">
            <button className="island-btn" onClick={() => setHint(false)}>
              Let&apos;s go
            </button>
            <button className="island-btn island-btn-ghost" onClick={onExit}>
              Skip to classic site
            </button>
          </div>
        </div>
      ) : null}

      {!hint && !mobile ? (
        <p className="island-keys" aria-hidden>
          WASD move · Shift run · Space jump · E interact · drag to turn
        </p>
      ) : null}

      {toast ? (
        <div className="island-toast" role="status">
          {toast}
        </div>
      ) : null}

      {/* info card */}
      {card ? (
        <div className="island-card-wrap" data-ui onClick={(e) => e.target === e.currentTarget && closeCard()}>
          <article className="island-card" role="dialog" aria-labelledby="island-card-title" style={{ ["--accent" as string]: card.color }}>
            <div className="island-card-head">
              <span>{card.kicker}</span>
              <button onClick={closeCard} className="island-x" aria-label="Close" autoFocus>
                ✕
              </button>
            </div>
            <div className="island-card-body">
              {card.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={card.image} alt="" className="island-card-img" loading="lazy" />
              ) : null}
              <h2 id="island-card-title">{card.title}</h2>
              {card.subtitle ? <p className="island-sub">{card.subtitle}</p> : null}
              {card.period ? <p className="island-period">{card.period}</p> : null}
              {card.body?.map((b, i) => <p key={i}>{b}</p>)}
              {card.bullets?.length ? (
                <ul>
                  {card.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              ) : null}
              {card.tags?.length ? (
                <div className="island-tags">
                  {card.tags.map((t, i) => (
                    <span key={i}>{t}</span>
                  ))}
                </div>
              ) : null}
              {card.links?.length ? (
                <div className="island-links">
                  {card.links.map((l) => (
                    <a key={l.href} href={l.href} target={l.href.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer" className="island-btn">
                      {l.label} ↗
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
            <p className="island-card-foot">{mobile ? "Tap ✕ to close" : "E or Esc to close"}</p>
          </article>
        </div>
      ) : null}

      {mobile && !card ? <TouchControls game={game} onAct={interact} onFirstTouch={() => setHint(false)} /> : null}

      <div className={"island-loading " + (ready ? "is-done" : "")}>
        <div className="island-loading-ball" />
        <p>Inflating the island…</p>
      </div>
    </div>
  )
}

function TouchControls({ game, onAct, onFirstTouch }: { game: ReturnType<typeof createGame>; onAct: () => void; onFirstTouch: () => void }) {
  const base = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)
  const active = useRef<number | null>(null)
  const move = (e: React.PointerEvent) => {
    if (active.current !== e.pointerId || !base.current || !knob.current) return
    const r = base.current.getBoundingClientRect()
    const R = r.width / 2
    let dx = e.clientX - (r.left + R)
    let dy = e.clientY - (r.top + R)
    const d = Math.hypot(dx, dy)
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R }
    knob.current.style.transform = "translate(" + dx + "px," + dy + "px)"
    game.input.joy.x = dx / R
    game.input.joy.y = dy / R
  }
  const end = () => {
    active.current = null
    game.input.joy.x = 0
    game.input.joy.y = 0
    if (knob.current) knob.current.style.transform = ""
  }
  return (
    <>
      <div
        ref={base}
        className="island-joy"
        data-ui
        onPointerDown={(e) => {
          active.current = e.pointerId
          ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
          onFirstTouch()
          move(e)
        }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        aria-label="Movement joystick"
      >
        <div ref={knob} className="island-knob" />
      </div>
      <div className="island-actions" data-ui>
        <button
          className="island-act"
          onPointerDown={() => {
            game.input.jump = true
            onFirstTouch()
          }}
          aria-label="Jump"
        >
          ⤒
        </button>
        <button className="island-act island-act-main" onClick={onAct} aria-label="Interact">
          ✋
        </button>
      </div>
    </>
  )
}
