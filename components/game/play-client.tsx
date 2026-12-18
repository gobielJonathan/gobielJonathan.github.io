"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useSyncExternalStore } from "react"

const emptySubscribe = () => () => {}
import { gameFont } from "./font"

const IslandGame = dynamic(() => import("./game"), { ssr: false })

function hasWebGL() {
  try {
    const c = document.createElement("canvas")
    return !!(c.getContext("webgl2") || c.getContext("webgl"))
  } catch {
    return false
  }
}

export default function PlayClient() {
  const router = useRouter()
  const webgl = useSyncExternalStore<boolean | null>(emptySubscribe, hasWebGL, () => null)

  useEffect(() => {
    const html = document.documentElement
    html.classList.remove("island-pending")
    if (webgl) html.classList.add("island-active")
    return () => {
      html.classList.remove("island-active")
      html.classList.remove("island-pending")
    }
  }, [webgl])

  const exit = useCallback(() => {
    document.documentElement.classList.remove("island-active", "island-pending")
    router.push("/")
  }, [router])

  if (webgl === true) return <IslandGame onExit={exit} />

  if (webgl === false) {
    return (
      <div className={`flex min-h-[100svh] items-center justify-center bg-[#8ed6ff] p-6 text-[#2b2d42] ${gameFont.className}`}>
        <div className="w-full max-w-md rounded-[26px] border-4 border-[#2b2d42] bg-[#fff4e0] p-6 text-center shadow-[0_8px_0_#2b2d42]">
          <p className="text-xs font-bold uppercase tracking-widest opacity-70">Gobiel Island</p>
          <h1 className="mt-2 text-3xl font-bold leading-tight">WebGL isn&apos;t available here</h1>
          <p className="mt-3 text-base font-medium leading-relaxed opacity-85">
            This browser or device can&apos;t run the 3D island right now, but the full portfolio has every project, role, and post.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-2xl border-[3px] border-[#2b2d42] bg-[#ff6b5b] px-5 py-2 font-bold text-[#2b2d42] shadow-[0_4px_0_#2b2d42] transition-transform active:translate-y-1 active:shadow-[0_1px_0_#2b2d42]"
          >
            Back to portfolio
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3.5 bg-[#8ed6ff] text-[#2b2d42] ${gameFont.className}`}>
      <div className="island-loading-ball" />
      <p className="text-lg font-bold">Inflating the island…</p>
    </div>
  )
}
