"use client"

import * as THREE from "three"
import { Canvas } from "@react-three/fiber"
import { createPortal } from "react-dom"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import World from "./world"
import { DOCK, PLACES, REWARD_CARD, SKILLS, SKILLS_CARD, SPOTS, type Card } from "./data"
import { clamp, createGame } from "./state"
import { SNAPS, STOPS, TOUR_LEN, nearestU } from "./tour"
import { gameFont } from "./font"
import { setFontFamily } from "./textures"
import { Sfx } from "./sfx"
import { Music, areaAt } from "./music"

type Props = { onExit: () => void }

export default function IslandGame({ onExit }: Props) {
  const [host] = useState<HTMLElement | null>(() => {
    if (typeof document === "undefined") return null
    const el = document.createElement("div")
    el.id = "island-root"
    return el
  })
  useEffect(() => {
    if (!host) return
    document.body.appendChild(host)
    return () => host.remove()
  }, [host])
  if (!host) return null
  return createPortal(<GameApp onExit={onExit} />, host)
}

const GAME_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"])
const SAVE_KEY = "gobiel-island:v1"
const MUSIC_KEY = "gobiel-island:music"
type Save = { gems: string[]; visited: string[]; duck: boolean; done: boolean; low?: boolean }

function loadSave(): Save | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    return raw ? (JSON.parse(raw) as Save) : null
  } catch {
    return null
  }
}

const CONFETTI_COLORS = ["#ff6b5b", "#ffc93c", "#2ec4b6", "#8c5cf0", "#ffffff"]

function GameApp({ onExit }: Props) {
  const mobile = useMemo(() => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768, [])
  const saved = useMemo(loadSave, [])
  const game = useMemo(() => {
    const g = createGame(mobile)
    if (saved) {
      saved.gems?.forEach((id) => SKILLS.some((s) => s.id === id) && g.collected.add(id))
      saved.visited?.forEach((id) => PLACES.some((p) => p.id === id) && g.visited.add(id))
      g.duck = !!saved.duck
    }
    return g
  }, [mobile, saved])
  const sfx = useMemo(() => new Sfx(), [])
  const doneRef = useRef(!!saved?.done)
  const rootRef = useRef<HTMLDivElement>(null)
  const promptRef = useRef<HTMLButtonElement>(null)
  const fillRef = useRef<HTMLDivElement>(null)
  const arrowRef = useRef<HTMLSpanElement>(null)
  const nextRef = useRef<HTMLSpanElement>(null)
  const tourBarRef = useRef<HTMLDivElement>(null)
  const [fontsReady, setFontsReady] = useState(false)
  const [near, setNear] = useState<string | null>(null)
  const [card, setCard] = useState<Card | null>(null)
  const [count, setCount] = useState(game.collected.size)
  const [toast, setToast] = useState<string | null>(null)
  const [hint, setHint] = useState(true)
  const [sound, setSound] = useState(false)
  const [ready, setReady] = useState(false)
  const [, setQv] = useState(0)
  const [questsOpen, setQuestsOpen] = useState(!mobile)
  const [low, setLow] = useState<boolean>(() => {
    if (typeof saved?.low === "boolean") return saved.low
    const nav = navigator as Navigator & { deviceMemory?: number }
    return mobile && ((nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4)
  })
  const [confetti, setConfetti] = useState<number | null>(null)

  useEffect(() => () => sfx.dispose(), [sfx])

  // ── background music: generated live, starts on the first gesture ──
  const music = useMemo(() => new Music(mobile), [mobile])
  const [musicOn, setMusicOn] = useState<boolean>(() => {
    try {
      const v = window.localStorage.getItem(MUSIC_KEY)
      if (v === "on" || v === "off") return v === "on"
    } catch {
      /* ignore */
    }
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  })
  const musicOnRef = useRef(musicOn)
  musicOnRef.current = musicOn
  useEffect(() => () => music.dispose(), [music])
  useEffect(() => {
    const kick = () => {
      if (musicOnRef.current && music.state !== "running") void music.start()
    }
    const evs = ["keydown", "pointerdown", "touchend", "click", "wheel"] as const
    evs.forEach((e) => window.addEventListener(e, kick, { capture: true, passive: true }))
    const vis = () => music.setHidden(document.hidden)
    document.addEventListener("visibilitychange", vis)
    return () => {
      evs.forEach((e) => window.removeEventListener(e, kick, { capture: true }))
      document.removeEventListener("visibilitychange", vis)
    }
  }, [music])
  const toggleMusic = () => {
    const on = !musicOn
    setMusicOn(on)
    try {
      window.localStorage.setItem(MUSIC_KEY, on ? "on" : "off")
    } catch {
      /* ignore */
    }
    if (on) void music.start()
    else music.stop()
  }

  const persist = useCallback(
    (extra?: Partial<Save>) => {
      try {
        const s: Save = { gems: [...game.collected], visited: [...game.visited], duck: game.duck, done: doneRef.current, low, ...extra }
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(s))
      } catch {
        /* private mode: progress just won't stick */
      }
    },
    [game, low],
  )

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
    window.setTimeout(() => setToast((t) => (t === m ? null : t)), 2400)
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

  const checkComplete = useCallback(() => {
    if (doneRef.current) return
    if (game.visited.size < PLACES.length || game.collected.size < SKILLS.length || !game.duck) return
    doneRef.current = true
    persist()
    sfx.fanfare()
    music.duck(3.2)
    music.stinger("quest")
    setConfetti(Date.now())
    window.setTimeout(() => setConfetti(null), 4200)
    window.setTimeout(() => openCard(REWARD_CARD, "reward"), 1100)
  }, [game, persist, sfx, openCard, music])

  const interact = useCallback(() => {
    if (game.cardOpen) return closeCard()
    const s = SPOTS.find((x) => x.id === game.near)
    if (!s) return
    openCard(s.id === "skills" ? SKILLS_CARD(game.collected) : s.card, s.id)
  }, [game, openCard, closeCard])

  const onNear = useCallback(
    (id: string | null) => {
      setNear(id)
      if (!id) return
      const s = SPOTS.find((x) => x.id === id)
      if (!s) return
      let changed = false
      if (s.place && !game.visited.has(s.place)) {
        game.visited.add(s.place)
        const label = PLACES.find((p) => p.id === s.place)?.label ?? s.place
        showToast("Visited " + label + " · " + game.visited.size + "/" + PLACES.length)
        sfx.visit()
        music.stinger("visit")
        changed = true
      }
      if (id === "duck" && !game.duck) {
        game.duck = true
        showToast("Quest: you found the duck!")
        sfx.quack()
        changed = true
      }
      if (changed) {
        setQv((v) => v + 1)
        persist()
        checkComplete()
      }
    },
    [game, showToast, sfx, persist, checkComplete, music],
  )

  const onCollect = useCallback(
    (id: string) => {
      const sk = SKILLS.find((s) => s.id === id)
      const n = game.collected.size
      setCount(n)
      setQv((v) => v + 1)
      persist()
      if (n === SKILLS.length) {
        sfx.fanfare()
        music.stinger("quest")
        showToast("All 11 skill gems!")
        if (game.visited.size < PLACES.length || !game.duck) window.setTimeout(() => openCard(SKILLS_CARD(game.collected)), 700)
      } else {
        sfx.pickup()
        music.stinger("gem")
        showToast("+ " + (sk?.name ?? "skill") + " · " + (sk?.group ?? "") + " (" + n + "/" + SKILLS.length + ")")
      }
      checkComplete()
    },
    [game, sfx, showToast, openCard, persist, checkComplete, music],
  )

  const placePrompt = useCallback((x: number, y: number, visible: boolean) => {
    const el = promptRef.current
    if (!el) return
    el.style.opacity = visible ? "1" : "0"
    el.style.pointerEvents = visible ? "auto" : "none"
    // sits just below the player's feet, so it never covers the sign being read
    if (visible) el.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px) translate(-50%,12px)"
  }, [])

  // ── scroll tour ───────────────────────────────────────────────
  const snapTimer = useRef<number | undefined>(undefined)
  const nudge = useCallback(
    (du: number) => {
      if (game.cardOpen) return
      const t = game.tour
      if (!t.active) {
        // coming back from free roam: re-join the path at the nearest point
        t.u = t.target = nearestU(game.pos.x, game.pos.z)
        t.active = true
      }
      t.target = clamp(t.target + du, 0, 1)
      setHint(false)
      window.clearTimeout(snapTimer.current)
      snapTimer.current = window.setTimeout(() => {
        let best = t.target, bd = 0.022
        for (const u of SNAPS) if (Math.abs(u - t.target) < bd) { bd = Math.abs(u - t.target); best = u }
        t.target = best
      }, 450)
    },
    [game],
  )
  const goTo = useCallback(
    (u: number) => {
      const t = game.tour
      if (!t.active) {
        t.u = nearestU(game.pos.x, game.pos.z)
        t.active = true
      }
      t.target = u
      setHint(false)
    },
    [game],
  )

  // HUD loop: tour progress + compass to the next unvisited place
  useEffect(() => {
    let raf = 0, frame = 0, lastU = 0, lastLabel = ""
    const loop = () => {
      raf = requestAnimationFrame(loop)
      frame++
      if (game.tour.active) lastU = game.tour.u
      else if (frame % 12 === 0) lastU = nearestU(game.pos.x, game.pos.z)
      if (frame % 15 === 0) {
        music.setArea(areaAt(game.pos.x, game.pos.z))
        music.setRunning(game.speed > 6)
      }
      if (fillRef.current) fillRef.current.style.width = (lastU * 100).toFixed(1) + "%"
      if (tourBarRef.current) tourBarRef.current.dataset.active = game.tour.active ? "1" : "0"
      let tx = 0, tz = 0, label = ""
      const place = PLACES.find((p) => !game.visited.has(p.id))
      if (place) { tx = place.x; tz = place.z; label = place.label }
      else if (game.collected.size < SKILLS.length) {
        let bd = Infinity
        for (const s of SKILLS) {
          if (game.collected.has(s.id)) continue
          const d = Math.hypot(s.x - game.pos.x, s.z - game.pos.z)
          if (d < bd) { bd = d; tx = s.x; tz = s.z }
        }
        label = "Skill gem"
      } else if (!game.duck) { tx = DOCK.x; tz = DOCK.z1 - 1; label = "The end of the dock?" }
      const dx = tx - game.pos.x, dz = tz - game.pos.z
      const yaw = game.camYaw
      const fwd = -dx * Math.sin(yaw) - dz * Math.cos(yaw)
      const right = dx * Math.cos(yaw) - dz * Math.sin(yaw)
      const ang = Math.atan2(right, fwd)
      if (arrowRef.current) {
        arrowRef.current.style.transform = "rotate(" + ang.toFixed(3) + "rad)"
        arrowRef.current.style.visibility = label ? "visible" : "hidden"
      }
      const text = label ? "Next: " + label + " · " + Math.round(Math.hypot(dx, dz)) + " m" : "All quests done!"
      if (text !== lastLabel && nextRef.current) { nextRef.current.textContent = text; lastLabel = text }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [game, music])

  // keyboard, mouse drag to orbit, wheel + swipe to tour
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return
      if (GAME_KEYS.has(e.code)) {
        game.input.keys.add(e.code)
        if (!e.code.startsWith("Shift")) setHint(false)
        e.preventDefault()
      } else if (e.code === "Space") {
        if (!game.cardOpen) {
          game.input.jump = true
          e.preventDefault()
        }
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
    let swipe: { id: number; y: number } | null = null
    const pd = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("[data-ui]")) return
      if (e.pointerType === "mouse") drag = { x: e.clientX, yaw: game.camYaw }
      else swipe = { id: e.pointerId, y: e.clientY }
    }
    const pm = (e: PointerEvent) => {
      if (drag) game.camYaw = drag.yaw - (e.clientX - drag.x) * 0.006
      if (swipe && swipe.id === e.pointerId) {
        const dy = swipe.y - e.clientY
        swipe.y = e.clientY
        nudge((dy * 0.035) / TOUR_LEN)
      }
    }
    const pu = (e: PointerEvent) => {
      drag = null
      if (swipe && swipe.id === e.pointerId) swipe = null
    }
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest(".island-card-wrap")) return
      e.preventDefault()
      e.stopPropagation()
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY
      nudge((clamp(dy, -240, 240) * 0.024) / TOUR_LEN)
    }
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    window.addEventListener("blur", blur)
    el.addEventListener("pointerdown", pd)
    window.addEventListener("pointermove", pm)
    window.addEventListener("pointerup", pu)
    window.addEventListener("pointercancel", pu)
    el.addEventListener("wheel", wheel, { passive: false })
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
      window.removeEventListener("blur", blur)
      el.removeEventListener("pointerdown", pd)
      window.removeEventListener("pointermove", pm)
      window.removeEventListener("pointerup", pu)
      window.removeEventListener("pointercancel", pu)
      el.removeEventListener("wheel", wheel)
    }
  }, [game, interact, closeCard, nudge])

  const toggleSound = async () => {
    const on = !sound
    setSound(on)
    try {
      await sfx.enable(on)
    } catch {
      setSound(false)
    }
  }

  const toggleLow = () => {
    const v = !low
    setLow(v)
    setReady(false)
    persist({ low: v })
  }

  const resetProgress = () => {
    game.collected.clear()
    game.visited.clear()
    game.duck = false
    doneRef.current = false
    try {
      window.localStorage.removeItem(SAVE_KEY)
    } catch {
      /* ignore */
    }
    window.location.reload()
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
      return new THREE.WebGLRenderer({ canvas, antialias: !mobile && !low, powerPreference: "high-performance" })
    },
    [mobile, low],
  )

  const nearSpot = near ? SPOTS.find((s) => s.id === near) : null
  const questsDone = (game.visited.size === PLACES.length ? 1 : 0) + (count === SKILLS.length ? 1 : 0) + (game.duck ? 1 : 0)

  return (
    <div ref={rootRef} className={"island " + gameFont.className} style={{ touchAction: "none" }} data-lenis-prevent>
      {fontsReady ? (
        <Canvas
          key={low ? "lo" : "hi"}
          gl={glFactory}
          flat
          shadows={low ? false : "basic"}
          dpr={low ? 1 : [1, mobile ? 1.5 : 1.75]}
          camera={{ fov: 42, near: 0.1, far: 200, position: [0, 8, 16] }}
          onCreated={() => window.setTimeout(() => setReady(true), 300)}
          aria-label="Gobiel Island, a small 3D game version of Jonathan Gobiel's portfolio"
        >
          <World game={game} low={low} onNear={onNear} onCollect={onCollect} placePrompt={placePrompt} onStep={() => sfx.step()} onJump={() => sfx.jump()} />
        </Canvas>
      ) : null}

      {/* HUD */}
      <div className="island-hud" data-ui>
        <div className="island-hud-left">
          <div className="island-chip island-title">
            <span className="island-dot" /> Gobiel Island
          </div>
          <button className="island-chip" onClick={() => setQuestsOpen((o) => !o)} aria-expanded={questsOpen} aria-controls="island-quests">
            <span className="island-scroll-ico" aria-hidden /> <span className="island-lbl">Quests</span> {questsDone}/3
          </button>
          {questsOpen ? (
            <div className="island-quests" id="island-quests">
              <Quest done={game.visited.size === PLACES.length} label={"Visit all " + PLACES.length + " places"} n={game.visited.size} of={PLACES.length}>
                <div className="island-quest-places">
                  {PLACES.map((p) => (
                    <span key={p.id} className={game.visited.has(p.id) ? "is-on" : ""}>
                      {p.label}
                    </span>
                  ))}
                </div>
              </Quest>
              <Quest done={count === SKILLS.length} label={"Collect " + SKILLS.length + " skill gems"} n={count} of={SKILLS.length} />
              <Quest done={game.duck} label="Find the duck" n={game.duck ? 1 : 0} of={1}>
                {!game.duck ? <p className="island-quest-hint">Hint: ask the cat near the dock.</p> : null}
              </Quest>
              <div className="island-quest-tools">
                <button className="island-mini" onClick={toggleLow} aria-pressed={low}>
                  Detail: {low ? "low" : "high"}
                </button>
                <button className="island-mini" onClick={resetProgress}>
                  Reset progress
                </button>
              </div>
            </div>
          ) : null}
        </div>
        <div className="island-hud-right">
          <button className="island-chip" onClick={() => openCard(SKILLS_CARD(game.collected))} aria-label={"Skill gems: " + count + " of " + SKILLS.length}>
            <span className="island-gem" aria-hidden /> {count}/{SKILLS.length}
          </button>
          <button className={"island-chip island-music" + (musicOn ? " is-on" : "")} onClick={toggleMusic} aria-pressed={musicOn} aria-label="Background music" data-music>
            <span aria-hidden>♫</span>
            <span className="island-lbl">Music</span> {musicOn ? "on" : "off"}
          </button>
          <button className="island-chip" onClick={toggleSound} aria-pressed={sound} aria-label="Sound effects">
            <span aria-hidden>♪</span>
            <span className="island-lbl">SFX</span> {sound ? "on" : "off"}
          </button>
          <button className="island-chip" onClick={onExit} aria-label="Classic site">
            Classic<span className="island-lbl">&nbsp;site</span>
          </button>
        </div>
      </div>

      {/* compass */}
      <div className="island-compass" aria-live="polite">
        <span ref={arrowRef} className="island-arrow" aria-hidden>
          ▲
        </span>
        <span ref={nextRef}>Next: About Me house</span>
      </div>

      {/* tour progress */}
      <div ref={tourBarRef} className="island-tour" data-ui>
        <p className="island-tour-label">{mobile ? "Swipe up/down to tour" : "Scroll to tour"}</p>
        <div className="island-tour-track">
          <div ref={fillRef} className="island-tour-fill" />
          {STOPS.map((s) => (
            <button key={s.id} className={"island-tour-stop" + (s.id === "start" || s.id === "now" || s.id === "skills" ? " is-minor" : "")} style={{ left: s.u * 100 + "%" }} onClick={() => goTo(s.u)} aria-label={"Go to " + s.label}>
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* world-space prompt with a peek of what's here */}
      <button ref={promptRef} className="island-prompt" data-ui data-prompt onClick={interact} style={{ opacity: 0 }}>
        <span className="island-peek">{nearSpot?.peek ?? ""}</span>
        <span className="island-prompt-act">
          <span className="island-key">{mobile ? "✋" : "E"}</span> {nearSpot?.verb ?? ""}
        </span>
      </button>

      {/* first-run hint */}
      {hint && ready ? (
        <div className="island-hint" data-ui>
          <p className="island-hint-title">Welcome to Gobiel Island!</p>
          {mobile ? (
            <p>Swipe up to take the tour · stick to roam · ✋ to read things</p>
          ) : (
            <p>
              <b>Scroll</b> to take the tour, or roam with <span className="island-key">W</span>
              <span className="island-key">A</span>
              <span className="island-key">S</span>
              <span className="island-key">D</span> · <span className="island-key">E</span> to read things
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
          Scroll tour · WASD roam · Shift run · Space jump · E interact · drag to turn
        </p>
      ) : null}

      {toast ? (
        <div className="island-toast" role="status">
          {toast}
        </div>
      ) : null}

      {confetti ? (
        <div className="island-confetti" aria-hidden key={confetti}>
          {Array.from({ length: mobile ? 50 : 90 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animationDelay: ((i * 53) % 900) / 1000 + "s",
                animationDuration: 2.2 + ((i * 29) % 12) / 10 + "s",
                transform: "rotate(" + ((i * 47) % 360) + "deg)",
              }}
            />
          ))}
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
              {card.sections?.map((s) => (
                <section key={s.title} className="island-section">
                  <h3>{s.title}</h3>
                  <ul>
                    {s.items.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </section>
              ))}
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
                    <a key={l.href} href={l.href} target={l.href.startsWith("/") || l.href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer" className="island-btn">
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

function Quest({ done, label, n, of, children }: { done: boolean; label: string; n: number; of: number; children?: React.ReactNode }) {
  return (
    <div className={"island-quest" + (done ? " is-done" : "")}>
      <span className="island-check" aria-hidden>
        {done ? "✓" : ""}
      </span>
      <div>
        <p>
          {label} <b>{n}/{of}</b>
        </p>
        {children}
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
