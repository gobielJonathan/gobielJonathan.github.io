"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useState } from "react"

const Museum = dynamic(() => import("./museum"), { ssr: false })

type Mode = "pending" | "museum" | "classic"

function hasWebGL() {
  try {
    const c = document.createElement("canvas")
    return !!(c.getContext("webgl2") || c.getContext("webgl"))
  } catch {
    return false
  }
}

/**
 * Decides between the 3D museum tour and the classic 2D page.
 * The classic page is always server-rendered underneath, so crawlers, no-JS visitors,
 * reduced-motion users and devices without WebGL get the full content.
 */
export default function MuseumGate() {
  const [mode, setMode] = useState<Mode>("pending")
  const [canTour, setCanTour] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const gl = hasWebGL()
    setCanTour(gl)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const deepLink = window.location.hash && window.location.hash !== "#home"
    const chosenClassic = sessionStorage.getItem("museum:classic") === "1"
    if (params.has("museum") && gl) return setMode("museum")
    if (!gl || reduce || params.has("classic") || deepLink || chosenClassic) return setMode("classic")
    setMode("museum")
  }, [])

  useEffect(() => {
    const html = document.documentElement
    html.classList.remove("museum-pending")
    html.classList.toggle("museum-active", mode === "museum")
    return () => html.classList.remove("museum-active")
  }, [mode])

  const exit = useCallback(() => {
    sessionStorage.setItem("museum:classic", "1")
    setMode("classic")
    window.scrollTo(0, 0)
  }, [])
  const enter = useCallback(() => {
    sessionStorage.removeItem("museum:classic")
    setMode("museum")
  }, [])

  if (mode === "museum") return <Museum onExit={exit} />
  if (mode === "classic" && canTour)
    return (
      <button
        onClick={enter}
        className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/85 px-4 py-2 text-sm font-medium text-foreground shadow-lg backdrop-blur transition hover:-translate-y-0.5"
      >
        <span aria-hidden>🏛</span> Take the 3D tour
      </button>
    )
  return null
}
