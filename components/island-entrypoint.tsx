"use client"

import { useEffect, useState, useSyncExternalStore } from "react"

const emptySubscribe = () => () => {}
import { createPortal } from "react-dom"
import Link from "next/link"
import { ArrowRight, Compass, Gamepad2, Music, Sparkles } from "lucide-react"
import { useIslandProgress } from "@/components/game/progress"

/**
 * Tactile game-cartridge / island-postcard entrypoint rendered above the fold in the Hero.
 * Zero WebGL on initial load: uses a 44 KB WebP postcard of the actual 3D island.
 */
export function IslandHeroCard() {
  const p = useIslandProgress()

  const badge = p.done
    ? { text: "100% Completed · ★", tone: "bg-[#2ec4b6] text-[#2b2d42]" }
    : p.started
      ? { text: `${p.places}/${p.totalPlaces} places · ${p.gems}/${p.totalGems} gems`, tone: "bg-[#ffc93c] text-[#2b2d42]" }
      : { text: "~2 min playable tour", tone: "bg-[#ffc93c] text-[#2b2d42]" }

  const headline = p.done
    ? "You know Jonathan now — visit again?"
    : p.started
      ? "Continue exploring Gobiel Island"
      : "Explore my portfolio as a tiny 3D game"

  const ctaLabel = p.done ? "Play again" : p.started ? "Continue exploring" : "Play Gobiel Island"

  return (
    <div
      id="island-hero-card"
      className="group relative rounded-[1.5rem] border-[2.5px] border-[#2b2d42] bg-[#fff4e0] p-3.5 text-[#2b2d42] shadow-[0_6px_0_#2b2d42] transition-transform duration-200 hover:-translate-y-0.5 dark:border-[#3f4562] dark:shadow-[0_6px_0_#111524] sm:p-4"
    >
      {/* Top cartridge strip */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-[#2b2d42]/80">
          <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#2b2d42] bg-[#ff6b5b]" aria-hidden />
          Gobiel Island · 3D
        </span>
        <span
          data-island-progress
          className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#2b2d42] px-2.5 py-0.5 font-mono text-[0.65rem] font-semibold ${badge.tone}`}
        >
          {badge.text}
        </span>
      </div>

      {/* Sunlit postcard preview */}
      <Link
        href="/play"
        aria-label={`${ctaLabel} — launch the 3D island`}
        className="relative block overflow-hidden rounded-[1rem] border-[2.5px] border-[#2b2d42] bg-[#8ed6ff]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/island-preview.webp"
          alt="Gobiel Island 3D game preview showing the About Me house, 2017 Career Road signpost, Bot Workshop, Arcade, and character"
          width={1200}
          height={700}
          fetchPriority="high"
          className="aspect-[16/7.8] sm:aspect-[16/9.4] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border-2 border-[#2b2d42] bg-[#fff4e0]/95 px-2.5 py-1 text-[0.7rem] font-bold text-[#2b2d42] shadow-[0_2px_0_#2b2d42]">
          <Music className="h-3 w-3 text-[#ff6b5b]" aria-hidden />
          Interactive soundtrack
        </span>
        <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border-2 border-[#2b2d42] bg-[#ffc93c] px-2.5 py-1 text-[0.7rem] font-bold text-[#2b2d42] shadow-[0_2px_0_#2b2d42] transition-transform duration-200 group-hover:scale-105">
          <Gamepad2 className="h-3.5 w-3.5" aria-hidden />
          Start
        </span>
      </Link>

      {/* Inviting hook + real facts */}
      <div className="mt-2.5 sm:mt-3.5">
        <h2 className="font-display text-lg font-bold leading-snug tracking-[-0.03em] text-[#2b2d42] sm:text-xl">
          {headline}
        </h2>
        <p className="mt-1.5 text-[0.84rem] leading-[1.5] text-[#2b2d42]/80 sm:text-[0.88rem]">
          Walk the <strong className="font-semibold text-[#2b2d42]">2017–2026 career road</strong> (BINUS → Tokopedia → DANA),
          peek inside the <strong className="font-semibold text-[#2b2d42]">AI bot workshop</strong>, collect{" "}
          <strong className="font-semibold text-[#2b2d42]">11 skill gems</strong>, and find the hidden duck.
        </p>

        {/* Control hints */}
        <div className="mt-2 flex flex-wrap gap-1.5 sm:mt-3">
          <span className="rounded-full border-[1.5px] border-[#2b2d42]/80 bg-white px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#2b2d42]">
            Scroll or WASD
          </span>
          <span className="rounded-full border-[1.5px] border-[#2b2d42]/80 bg-white px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#2b2d42]">
            Mobile joystick
          </span>
          <span className="rounded-full border-[1.5px] border-[#2b2d42]/80 bg-white px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#2b2d42]">
            No install
          </span>
        </div>

        {/* Primary tactile CTA */}
        <div className="mt-2.5 flex items-center gap-2.5 sm:mt-3.5">
          <Link
            href="/play"
            data-island-cta
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl border-[2.5px] border-[#2b2d42] bg-[#ff6b5b] px-4 py-2.5 text-sm font-bold text-[#2b2d42] shadow-[0_4px_0_#2b2d42] transition-all duration-150 hover:bg-[#ffc93c] active:translate-y-[3px] active:shadow-[0_1px_0_#2b2d42]"
          >
            {ctaLabel}
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  )
}

/**
 * Appears gently at bottom-left once the hero entrypoint scrolls out of view,
 * opposite the right-edge SocialDock so they never overlap.
 */
export function IslandFloatingPill() {
  const p = useIslandProgress()
  const [show, setShow] = useState(false)
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

  useEffect(() => {
    const el = document.getElementById("island-hero-card")
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        setShow(!entry.isIntersecting)
      },
      { threshold: 0.05 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const label = p.done
    ? "3D Island · 100%"
    : p.started
      ? `Continue 3D Island · ${p.places}/${p.totalPlaces}`
      : "Play 3D Island"

  if (!mounted) return null

  return createPortal(
    <div
      data-island-floating
      aria-hidden={!show}
      className={`fixed bottom-5 left-5 z-40 transition-all duration-300 ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <Link
        href="/play"
        tabIndex={show ? 0 : -1}
        className="group inline-flex min-h-[44px] items-center gap-2 rounded-full border-[2.5px] border-[#2b2d42] bg-[#ffc93c] px-4 py-2 text-sm font-bold text-[#2b2d42] shadow-[0_4px_0_#2b2d42] transition-all duration-150 hover:bg-[#ff6b5b] active:translate-y-[3px] active:shadow-[0_1px_0_#2b2d42]"
      >
        <Compass className="h-4 w-4 shrink-0" aria-hidden />
        <span>{label}</span>
        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </div>,
    document.body,
  )
}

/**
 * Clean, uncluttered contextual callout for the Experience section.
 */
export function IslandExperienceCallout() {
  const p = useIslandProgress()
  const sub = p.done
    ? "You already finished every quest — jump back in anytime."
    : p.started
      ? `You've visited ${p.places}/${p.totalPlaces} places and found ${p.gems}/${p.totalGems} skill gems so far.`
      : "Walk every signpost from BINUS 2017 to DANA 2026 in Gobiel Island."

  return (
    <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-[1.4rem] border-[2px] border-[#2b2d42] bg-[#fff4e0] px-5 py-4 text-[#2b2d42] shadow-[0_4px_0_#2b2d42] dark:border-[#3f4562] dark:shadow-[0_4px_0_#111524] sm:flex-row sm:items-center sm:px-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#2b2d42] bg-[#ffc93c]">
          <Sparkles className="h-4 w-4 text-[#2b2d42]" aria-hidden />
        </span>
        <div>
          <p className="font-display text-base font-bold tracking-[-0.02em] text-[#2b2d42]">
            Rather play through this career road?
          </p>
          <p className="text-sm text-[#2b2d42]/80">{sub}</p>
        </div>
      </div>
      <Link
        href="/play"
        className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border-2 border-[#2b2d42] bg-[#ff6b5b] px-4 py-2 text-sm font-bold text-[#2b2d42] shadow-[0_3px_0_#2b2d42] transition-all duration-150 hover:bg-[#ffc93c] active:translate-y-[2px] active:shadow-[0_1px_0_#2b2d42]"
      >
        {p.started && !p.done ? "Continue Gobiel Island" : "Launch Gobiel Island"}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  )
}
