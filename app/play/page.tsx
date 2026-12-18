import type { Metadata } from "next"
import PlayClient from "@/components/game/play-client"

export const metadata: Metadata = {
  title: "Gobiel Island — Playable 3D Portfolio",
  description:
    "Explore Jonathan Gobiel's career road (2017–2026), AI bot workshop, featured projects, and 11 skill gems in a small playable 3D island.",
  alternates: { canonical: "/play" },
}

export default function PlayPage() {
  return <PlayClient />
}
