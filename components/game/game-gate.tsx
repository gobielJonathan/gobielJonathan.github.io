"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useState } from "react"

const IslandGame = dynamic(() => import("./game"), { ssr: false })

type Mode = "pending" | "game" | "classic"

function hasWebGL() {
  try {
    const c = document.createElement("canvas")
    return !!(c.getContext("webgl2") || c.getContext("webgl"))
  } catch {
    return false
  }
}

/**
 * Chooses between the 3D island game and the classic page. The classic page is always
 * server-rendered underneath, so crawlers, no-JS visitors, reduced-motion users and
 * devices without WebGL get all the content.
 */
export default function GameGate() {
  const [mode, setMode] = useState<Mode>("pending")
  const [canPlay, setCanPlay] = useState(false)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const gl = hasWebGL()
    setCanPlay(gl)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const deepLink = window.location.hash && window.location.hash !== "#home"
    const chose = sessionStorage.getItem("island:classic") === "1"
    if (q.has("play") && gl) return setMode("game")
    if (!gl || reduce || q.has("classic") || deepLink || chose) return setMode("classic")
    setMode("game")
  }, [])

  useEffect(() => {
    const html = document.documentElement
    html.classList.remove("island-pending")
    html.classList.toggle("island-active", mode === "game")
    return () => html.classList.remove("island-active")
  }, [mode])

  const exit = useCallback(() => {
    sessionStorage.setItem("island:classic", "1")
    setMode("classic")
    window.scrollTo(0, 0)
  }, [])
  const play = useCallback(() => {
    sessionStorage.removeItem("island:classic")
    setMode("game")
  }, [])

  if (mode === "game") return <IslandGame onExit={exit} />
  if (mode === "classic" && canPlay)
    return (
      <button onClick={play} className="island-launch">
        ▶ Play the island
      </button>
    )
  return null
}
