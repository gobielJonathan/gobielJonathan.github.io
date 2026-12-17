"use client"

import * as THREE from "three"
import { Canvas } from "@react-three/fiber"
import { createPortal } from "react-dom"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import MuseumScene from "./scene"
import { EXHIBITS, EXHIBIT_MAP, HERO_LINE, STOPS, stopIndex } from "./content"
import { createNav, clamp } from "./nav"
import { Ambience } from "./sound"
import { ChevronDown, ChevronUp, Eye, Volume2, VolumeX, X } from "lucide-react"

type Props = { onExit: () => void }

const N = STOPS.length
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]

type RendererKind = "WebGPU" | "WebGL2" | null

export default function Museum({ onExit }: Props) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => {
    const el = document.createElement("div")
    el.id = "museum-root"
    document.body.appendChild(el)
    setHost(el)
    return () => {
      el.remove()
    }
  }, [])
  if (!host) return null
  return createPortal(<MuseumApp onExit={onExit} />, host)
}

function MuseumApp({ onExit }: Props) {
  const mobile = useMemo(() => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768, [])
  const nav = useMemo(() => createNav(mobile), [mobile])
  const ambience = useMemo(() => new Ambience(), [])
  const rootRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const panelOpenRef = useRef(false)
  const [stop, setStop] = useState(0)
  const [panelId, setPanelId] = useState<string | null>(null)
  const [freeLook, setFreeLook] = useState(false)
  const [sound, setSound] = useState(false)
  const [ready, setReady] = useState(false)
  const [moved, setMoved] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [renderer, setRenderer] = useState<RendererKind>(null)
  const [heroGone, setHeroGone] = useState(false)
  const signTaps = useRef(0)

  useEffect(() => () => ambience.dispose(), [ambience])
  useEffect(() => {
    panelOpenRef.current = !!panelId
  }, [panelId])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3200)
  }, [])

  const toggleGold = useCallback(() => {
    nav.gold = !nav.gold
    ambience.chime(nav.gold ? 1320 : 660)
    showToast(nav.gold ? "Curator mode unlocked: the gallery turns to gold ✦" : "Curator mode off")
  }, [nav, ambience, showToast])

  const goTo = useCallback(
    (i: number) => {
      nav.target = clamp(i, 0, N - 1)
      setMoved(true)
    },
    [nav],
  )

  const closePanel = useCallback(() => {
    if (!nav.focusId) return
    nav.lastFocusId = nav.focusId
    nav.focusId = null
    setPanelId(null)
  }, [nav])

  const select = useCallback(
    (id: string) => {
      const ex = EXHIBIT_MAP[id]
      if (!ex) return
      nav.lastFocusId = nav.focusId ?? id
      nav.focusId = id
      nav.pulse[id] = 1
      const s = stopIndex(ex.hall)
      nav.target = s
      nav.p = s // the focus blend takes over the flight, so the path itself can settle
      setMoved(true)
      ambience.chime(ex.kind === "duck" ? 1046 : 784)
      if (ex.kind === "duck") showToast("🦆 Quack! Secret 1 of 2 found.")
      window.setTimeout(() => setPanelId(id), 260)
    },
    [nav, ambience, showToast],
  )

  const onSignTap = useCallback(() => {
    signTaps.current++
    if (signTaps.current === 5) {
      signTaps.current = 0
      toggleGold()
    }
  }, [toggleGold])

  const onProgress = useCallback((p: number) => {
    if (dotRef.current) dotRef.current.style.left = (p / (N - 1)) * 100 + "%"
    if (heroRef.current) {
      const o = clamp(1 - p * 3, 0, 1)
      heroRef.current.style.opacity = String(o)
      heroRef.current.style.transform = "translateY(" + (1 - o) * -24 + "px)"
      const gone = o < 0.05
      heroRef.current.style.visibility = gone ? "hidden" : "visible"
    }
  }, [])
  const onStop = useCallback((i: number) => {
    setStop(i)
    setHeroGone(i > 0)
  }, [])

  // ── input ──────────────────────────────────────────────────────
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    let snapTimer: number | undefined
    const snap = (delay = 650) => {
      window.clearTimeout(snapTimer)
      snapTimer = window.setTimeout(() => {
        nav.target = Math.round(nav.target)
      }, delay)
    }
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest("[data-museum-scroll]")) {
        e.stopPropagation()
        return
      }
      e.preventDefault()
      e.stopPropagation()
      if (panelOpenRef.current) {
        if (Math.abs(e.deltaY) > 40) closePanel()
        return
      }
      const d = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaY
      nav.target = clamp(nav.target + clamp(d, -120, 120) * 0.0024, 0, N - 1)
      setMoved(true)
      snap()
    }
    let down: { x: number; y: number; type: string; yaw: number; pitch: number; target: number; axis: "x" | "y" | null } | null = null
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("[data-museum-ui]")) return
      down = { x: e.clientX, y: e.clientY, type: e.pointerType, yaw: nav.yaw, pitch: nav.pitch, target: nav.target, axis: null }
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        nav.mouseX = (e.clientX / window.innerWidth) * 2 - 1
        nav.mouseY = (e.clientY / window.innerHeight) * 2 - 1
      }
      if (!down) return
      const dx = e.clientX - down.x
      const dy = e.clientY - down.y
      if (!nav.dragging && Math.hypot(dx, dy) < 7) return
      nav.dragging = true
      if (!down.axis) down.axis = Math.abs(dy) > Math.abs(dx) ? "y" : "x"
      const touchWalk = down.type !== "mouse" && !nav.freeLook && !panelOpenRef.current
      if (touchWalk && down.axis === "y") {
        nav.target = clamp(down.target - dy * 0.0065, 0, N - 1)
        setMoved(true)
      } else if (!panelOpenRef.current) {
        const k = nav.freeLook ? 0.005 : 0.003
        const lim = nav.freeLook ? Math.PI * 0.95 : 0.9
        nav.yaw = clamp(down.yaw + dx * k, -lim, lim)
        nav.pitch = clamp(down.pitch + dy * k * 0.8, -0.7, 0.7)
      }
    }
    const onUp = () => {
      if (down && nav.dragging) snap(250)
      down = null
      // let R3F see the click before we clear dragging
      window.setTimeout(() => (nav.dragging = false), 0)
    }
    let konami = 0
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      konami = k === KONAMI[konami] ? konami + 1 : k === KONAMI[0] ? 1 : 0
      if (konami === KONAMI.length) {
        konami = 0
        toggleGold()
        return
      }
      if ((e.target as HTMLElement).closest("input, textarea")) return
      if (e.key === "Escape") return closePanel()
      if (panelOpenRef.current) return
      if (["ArrowDown", "ArrowRight", "PageDown", " "].includes(e.key)) {
        e.preventDefault()
        goTo(Math.round(nav.target) + 1)
      } else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault()
        goTo(Math.round(nav.target) - 1)
      } else if (e.key === "Home") goTo(0)
      else if (e.key === "End") goTo(N - 1)
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    el.addEventListener("pointerdown", onDown)
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)
    window.addEventListener("keydown", onKey)
    return () => {
      window.clearTimeout(snapTimer)
      el.removeEventListener("wheel", onWheel)
      el.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      window.removeEventListener("keydown", onKey)
    }
  }, [nav, closePanel, goTo, toggleGold])

  useEffect(() => {
    console.log(
      "%c🏛  Welcome to the museum, curious visitor.%c\nTry the Konami code, or tap the name above the entrance five times.\nSource: https://github.com/gobielJonathan",
      "font-size:14px;font-weight:700;color:#d9b26f",
      "color:inherit",
    )
  }, [])

  // test hook for automated screenshots: /?debug
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("debug")) return
    ;(window as unknown as { __museum: unknown }).__museum = { select, goTo, close: closePanel, nav }
  }, [select, goTo, closePanel, nav])

  const toggleSound = async () => {
    if (sound) {
      ambience.stop()
      setSound(false)
    } else {
      setSound(true)
      try {
        await ambience.start()
      } catch {
        setSound(false)
      }
    }
  }
  const toggleFreeLook = () => {
    nav.freeLook = !nav.freeLook
    setFreeLook(nav.freeLook)
    showToast(nav.freeLook ? "Free look on: drag to look around" : "Guided tour: scroll or swipe to walk")
  }

  const panel = panelId ? EXHIBIT_MAP[panelId] : null
  const hallExhibits = panel ? EXHIBITS.filter((e) => e.hall === panel.hall && e.kind !== "duck") : []
  const pIdx = panel ? hallExhibits.findIndex((e) => e.id === panel.id) : -1
  const cur = STOPS[stop]
  const inHall = EXHIBITS.filter((e) => e.hall === cur.id && e.kind !== "duck")
  const hallCount = inHall.length
  const firstInHall = inHall[0]

  const glFactory = useCallback(
    async (defaults: { canvas: unknown }) => {
      const canvas = defaults.canvas as HTMLCanvasElement
      const params = new URLSearchParams(window.location.search)
      const gpu = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu
      // WebGPU is opt-in (?webgpu) until it is verified on real devices; WebGL2 is the default.
      if (gpu && params.has("webgpu")) {
        try {
          const adapter = await gpu.requestAdapter()
          if (adapter) {
            const { WebGPURenderer } = await import("three/webgpu")
            const r = new WebGPURenderer({ canvas, antialias: !mobile, powerPreference: "high-performance" })
            await r.init()
            setRenderer("WebGPU")
            return r as unknown as THREE.WebGLRenderer
          }
        } catch (err) {
          console.info("[museum] WebGPU unavailable, using WebGL2", err)
        }
      }
      setRenderer("WebGL2")
      return new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: "high-performance" })
    },
    [mobile],
  )

  return (
    <div ref={rootRef} className="museum fixed inset-0 z-[100] select-none overflow-hidden bg-[#0a0e19] text-[#f4efe4]" style={{ touchAction: "none" }} data-lenis-prevent>
      <Canvas
        gl={glFactory}
        dpr={[1, mobile ? 1.5 : 1.75]}
        camera={{ fov: 58, near: 0.1, far: 220, position: STOPS[0].pos }}
        onCreated={() => window.setTimeout(() => setReady(true), 350)}
        aria-label="3D museum tour of Jonathan Gobiel's work"
      >
        <MuseumScene nav={nav} onSelect={select} onStop={onStop} onProgress={onProgress} onSignTap={onSignTap} />
      </Canvas>

      {/* vignette */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(5,7,12,0.55) 100%)" }} />

      {/* top bar */}
      <div data-museum-ui className="absolute left-0 right-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-6">
        <div className="pointer-events-none">
          <p className="font-mono text-[0.62rem] uppercase tracking-[0.3em] text-[#d9b26f]">JG · Museum of work</p>
          <p key={cur.id} className="museum-fade mt-1 font-display text-lg font-semibold tracking-tight sm:text-2xl" aria-live="polite">
            {cur.numeral ? <span style={{ color: cur.accent }}>{cur.numeral} · </span> : null}
            {cur.label}
          </p>
        </div>
        <button onClick={onExit} className="museum-btn whitespace-nowrap px-3 text-xs">
          Classic site
        </button>
      </div>

      {/* entrance hero */}
      <div ref={heroRef} className="pointer-events-none absolute inset-x-0 bottom-[7.5rem] flex flex-col items-center px-6 pb-4 pt-24 text-center sm:bottom-[8.5rem]" style={{ background: "linear-gradient(to top, rgba(10,14,25,0.85), rgba(10,14,25,0.55) 60%, transparent)" }}>
        <p className="font-mono text-[0.6rem] uppercase tracking-[0.32em] text-[#d9b26f] sm:text-[0.65rem]">Welcome to the museum of</p>
        <h1 className="mt-2 font-display text-[2.6rem] font-bold leading-none tracking-[-0.04em] drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)] sm:text-7xl">Jonathan Gobiel</h1>
        <p className="mt-3 text-sm text-[#d8dcea] sm:text-xl">Product Engineer · DANA Indonesia · Jakarta</p>
        <p className="mt-3 line-clamp-3 max-w-xl text-[0.8rem] leading-5 text-[#b9bfd0] sm:line-clamp-none sm:text-base sm:leading-6">{HERO_LINE}</p>
        {!heroGone ? (
          <div className="pointer-events-auto mt-5 flex flex-wrap items-center justify-center gap-3" data-museum-ui>
            <button onClick={() => goTo(1)} className="museum-cta">
              Enter the museum <span aria-hidden>→</span>
            </button>
            <button onClick={onExit} className="museum-btn px-4 text-sm">
              Skip to classic site
            </button>
          </div>
        ) : null}
        <p className="mt-4 font-mono text-[0.58rem] uppercase tracking-[0.25em] text-[#9aa1b5]">
          {mobile ? "Swipe up to walk · tap exhibits" : "Scroll to walk · click exhibits · drag to look"}
        </p>
      </div>

      {/* hint */}
      {ready && !moved && heroGone ? (
        <p className="museum-fade pointer-events-none absolute inset-x-0 bottom-28 text-center font-mono text-[0.65rem] uppercase tracking-[0.25em] text-[#c9cede] sm:bottom-32">
          {mobile ? "Swipe up to walk · tap an exhibit" : "Scroll to walk · click an exhibit · drag to look"}
        </p>
      ) : null}

      {/* minimap */}
      <nav data-museum-ui aria-label="Museum halls" className="absolute bottom-4 left-1/2 w-[min(92vw,560px)] -translate-x-1/2 rounded-2xl border border-white/10 bg-[#0d111c]/75 px-5 pb-3 pt-4 backdrop-blur-md sm:bottom-6">
        <div className="relative mx-2 h-1 rounded-full bg-white/10">
          <div ref={dotRef} className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d9b26f] shadow-[0_0_14px_#d9b26f]" style={{ left: "0%" }} />
          {STOPS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => goTo(i)}
              aria-label={"Go to " + s.label}
              aria-current={i === stop ? "step" : undefined}
              className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ left: (i / (N - 1)) * 100 + "%" }}
            >
              <span className="mx-auto block h-2 w-2 rounded-full border" style={{ borderColor: s.accent, background: i <= stop ? s.accent : "transparent" }} />
            </button>
          ))}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[0.55rem] uppercase tracking-[0.14em] text-[#9aa1b5] sm:text-[0.6rem]">
          {STOPS.map((s, i) => (
            <button key={s.id} onClick={() => goTo(i)} className={(i === stop ? "text-[#f4efe4] " : "") + (mobile && i !== stop && i !== 0 && i !== N - 1 ? "opacity-0 sm:opacity-100 " : "") + "w-0 overflow-visible whitespace-nowrap first:text-left last:text-right"} style={{ display: "flex", justifyContent: i === 0 ? "flex-start" : i === N - 1 ? "flex-end" : "center" }}>
              {s.short}
            </button>
          ))}
        </div>
      </nav>

      {/* browse the current hall's exhibits (handy on narrow screens, and for keyboard users) */}
      {heroGone && !panel && hallCount > 0 ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-[6.6rem] flex justify-center sm:bottom-[7.6rem]">
          <button key={"browse" + cur.id} data-museum-ui onClick={() => select(firstInHall!.id)} className="museum-btn museum-fade pointer-events-auto px-4 text-xs">
            View {hallCount} exhibit{hallCount > 1 ? "s" : ""} in {cur.label}
          </button>
        </div>
      ) : null}

      {/* controls */}
      <div data-museum-ui className={"absolute bottom-[9.6rem] right-4 flex-col gap-2 sm:bottom-6 sm:right-6 " + (mobile && !heroGone ? "hidden" : "flex")}>
        <button onClick={() => goTo(Math.round(nav.target) - 1)} className="museum-icon" aria-label="Previous hall" disabled={stop === 0}>
          <ChevronUp className="h-4 w-4" />
        </button>
        <button onClick={() => goTo(Math.round(nav.target) + 1)} className="museum-icon" aria-label="Next hall" disabled={stop === N - 1}>
          <ChevronDown className="h-4 w-4" />
        </button>
        <button onClick={toggleFreeLook} className={"museum-icon " + (freeLook ? "museum-on" : "")} aria-pressed={freeLook} aria-label="Free look" title="Free look (drag to look around)">
          <Eye className="h-4 w-4" />
        </button>
        <button onClick={toggleSound} className={"museum-icon " + (sound ? "museum-on" : "")} aria-pressed={sound} aria-label="Ambient sound" title="Ambient sound">
          {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {/* exhibit panel */}
      {panel ? (
        <aside
          key={panel.id}
          data-museum-ui
          data-museum-scroll
          role="dialog"
          aria-labelledby="museum-panel-title"
          className={
            "museum-panel absolute z-10 overflow-y-auto border-white/10 bg-[#0d111c]/90 p-6 backdrop-blur-xl sm:p-8 " +
            (mobile ? "inset-x-0 bottom-0 max-h-[52vh] rounded-t-3xl border-t" : "bottom-0 right-0 top-0 w-[min(440px,40vw)] border-l")
          }
          style={{ touchAction: "pan-y" }}
        >
          <div className="flex items-start justify-between gap-4">
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.25em]" style={{ color: panel.accent }}>
              {panel.kicker}
            </p>
            <button onClick={closePanel} autoFocus className="museum-icon -mr-2 -mt-2 h-9 w-9 shrink-0" aria-label="Close exhibit">
              <X className="h-4 w-4" />
            </button>
          </div>
          <h2 id="museum-panel-title" className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em]">
            {panel.title}
          </h2>
          {panel.subtitle ? <p className="mt-1 text-sm text-[#b9bfd0]">{panel.subtitle}</p> : null}
          {panel.period ? <p className="mt-2 font-mono text-xs text-[#d9b26f]">{panel.period}</p> : null}
          {panel.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={panel.image} alt={panel.title} className="mt-5 w-full rounded-xl border border-white/10 object-cover" loading="lazy" />
          ) : null}
          {panel.body?.map((b, i) => (
            <p key={i} className="mt-4 text-[0.95rem] leading-7 text-[#dfe3ee]">
              {b}
            </p>
          ))}
          {panel.bullets?.length ? (
            <ul className="mt-4 space-y-2.5">
              {panel.bullets.map((b, i) => (
                <li key={i} className="flex gap-3 text-[0.92rem] leading-6 text-[#dfe3ee]">
                  <span style={{ color: panel.accent }}>—</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {panel.tags?.length ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {panel.tags.map((t) => (
                <span key={t} className="rounded-full border border-white/15 px-3 py-1 font-mono text-[0.65rem] text-[#c9cede]">
                  {t}
                </span>
              ))}
            </div>
          ) : null}
          {panel.links?.length ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {panel.links.map((l) => (
                <a key={l.href} href={l.href} target={l.href.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer" className="museum-cta !px-4 !py-2 text-sm">
                  {l.label} <span aria-hidden>↗</span>
                </a>
              ))}
            </div>
          ) : null}
          {hallExhibits.length > 1 && pIdx >= 0 ? (
            <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-4 font-mono text-[0.65rem] uppercase tracking-[0.18em] text-[#9aa1b5]">
              <button onClick={() => select(hallExhibits[(pIdx - 1 + hallExhibits.length) % hallExhibits.length].id)} className="hover:text-white">
                ← Prev
              </button>
              <span>
                {pIdx + 1} / {hallExhibits.length}
              </span>
              <button onClick={() => select(hallExhibits[(pIdx + 1) % hallExhibits.length].id)} className="hover:text-white">
                Next →
              </button>
            </div>
          ) : null}
        </aside>
      ) : null}

      {toast ? (
        <div className="pointer-events-none absolute inset-x-0 top-20 flex justify-center px-4">
          <div role="status" className="museum-fade rounded-full border border-[#d9b26f]/40 bg-[#0d111c]/85 px-4 py-2 text-center text-sm backdrop-blur">
            {toast}
          </div>
        </div>
      ) : null}

      {renderer ? (
        <p className="pointer-events-none absolute bottom-1 left-2 font-mono text-[0.5rem] uppercase tracking-[0.2em] text-white/25" data-renderer={renderer}>
          {renderer}
        </p>
      ) : null}

      {/* loading veil */}
      <div className={"pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#0a0e19] transition-opacity duration-700 " + (ready ? "opacity-0" : "opacity-100")}>
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#d9b26f]/20 border-t-[#d9b26f]" />
        <p className="mt-4 font-mono text-[0.65rem] uppercase tracking-[0.3em] text-[#d9b26f]">Unlocking the gallery…</p>
      </div>
    </div>
  )
}
