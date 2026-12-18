"use client"

import { useEffect, useState } from "react"

export const ISLAND_SAVE_KEY = "gobiel-island:v1"
export const TOTAL_PLACES = 5
export const TOTAL_GEMS = 11

export type IslandProgress = {
  places: number
  totalPlaces: number
  gems: number
  totalGems: number
  duck: boolean
  done: boolean
  started: boolean
}

const EMPTY: IslandProgress = {
  places: 0,
  totalPlaces: TOTAL_PLACES,
  gems: 0,
  totalGems: TOTAL_GEMS,
  duck: false,
  done: false,
  started: false,
}

export function readIslandProgress(): IslandProgress {
  if (typeof window === "undefined") return EMPTY
  try {
    const raw = window.localStorage.getItem(ISLAND_SAVE_KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as {
      gems?: unknown
      visited?: unknown
      duck?: unknown
      done?: unknown
    }
    const gems = Array.isArray(parsed.gems) ? Math.min(TOTAL_GEMS, parsed.gems.length) : 0
    const places = Array.isArray(parsed.visited) ? Math.min(TOTAL_PLACES, parsed.visited.length) : 0
    const duck = Boolean(parsed.duck)
    const done = Boolean(parsed.done) || (places >= TOTAL_PLACES && gems >= TOTAL_GEMS && duck)
    const started = places > 0 || gems > 0 || duck || done
    return { places, totalPlaces: TOTAL_PLACES, gems, totalGems: TOTAL_GEMS, duck, done, started }
  } catch {
    return EMPTY
  }
}

export function useIslandProgress(): IslandProgress {
  const [progress, setProgress] = useState<IslandProgress>(EMPTY)
  useEffect(() => {
    const sync = () => setProgress(readIslandProgress())
    sync()
    window.addEventListener("storage", sync)
    window.addEventListener("focus", sync)
    return () => {
      window.removeEventListener("storage", sync)
      window.removeEventListener("focus", sync)
    }
  }, [])
  return progress
}
