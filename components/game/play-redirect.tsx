"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** Keeps old /?play links working by sending them straight to /play without loading WebGL on /. */
export default function PlayRedirect() {
  const router = useRouter()
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (!q.has("play")) return
    const next = q.has("webgpu") ? "/play?webgpu=1" : "/play"
    router.replace(next)
  }, [router])
  return null
}
