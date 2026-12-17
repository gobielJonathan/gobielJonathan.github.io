import { companies } from "@/components/experience"
import { featured, archive } from "@/components/projects"
import { toolkit } from "@/components/about"
import { agentRoles, loopStages } from "@/lib/loop"
import { site } from "@/lib/site"

/** One small palette for the whole island. Nothing else gets a colour. */
export const C = {
  ink: "#2b2d42",
  cream: "#fff4e0",
  sky: "#8ed6ff",
  sea: "#3fb8e0",
  foam: "#e9fbff",
  grass: "#86cf5a",
  grassDark: "#5fae3e",
  sand: "#f5d58e",
  path: "#e8c07a",
  wood: "#b97a4a",
  woodDark: "#8a5532",
  coral: "#ff6b5b",
  sun: "#ffc93c",
  teal: "#2ec4b6",
  plum: "#8c5cf0",
  white: "#ffffff",
  skin: "#f3c29b",
} as const

export const RESUME_URL = "https://drive.google.com/file/d/1WO8bGA7hUkRZEiuic65JWbqfVST8iudG/view?usp=sharing"

export type Link = { label: string; href: string }
export type Card = {
  kicker: string
  title: string
  subtitle?: string
  period?: string
  body?: string[]
  bullets?: string[]
  tags?: string[]
  links?: Link[]
  image?: string
  color: string
}
/** Something you can walk up to and press E on. */
export type Spot = { id: string; verb: string; x: number; z: number; r: number; card: Card }

export const ISLAND_R = 30.5
export const SPAWN = { x: 0, z: 5 }

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
const year = (p: string) => (p.match(/\d{4}/) ?? [""])[0]

// ── Experience road: oldest → newest, walking east ─────────────────
export type Milestone = { id: string; year: string; short: string; x: number; card: Card; now?: boolean }
const roleCards = companies
  .flatMap((c) =>
    c.roles.map((r) => ({
      id: "role-" + slug(c.name + " " + r.title),
      year: year(r.period) || year(c.period),
      short: (c.name.startsWith("Tokopedia") ? "Tokopedia" : c.name.startsWith("Bina") ? "BINUS" : c.name.replace(" Indonesia", "")) + " · " + r.title.replace(", Web Platform", "").replace("Research & Development", "R&D"),
      card: {
        kicker: "Career road",
        title: r.title,
        subtitle: c.name,
        period: r.period,
        bullets: r.points,
        tags: r.tags,
        color: C.sun,
      } as Card,
      now: !!r.highlight,
    })),
  )
  .reverse()
const EDU: Omit<Milestone, "x"> = {
  id: "edu-binus",
  year: "2017",
  short: "BINUS · Computer Science",
  card: { kicker: "Career road · start", title: "Computer Science", subtitle: "Bina Nusantara University", period: "2017 – 2021", color: C.sun },
}
export const MILESTONES: Milestone[] = [EDU, ...roleCards].map((m, i) => ({ ...m, x: 8 + i * 4.4 }))
export const ROAD_Z = 3.2
export const MILESTONE_Z = 1.7

// ── Arcade: featured projects as cabinets, the rest on a billboard ─
export type Cabinet = { id: string; title: string; image?: string; x: number; z: number; color: string; card: Card }
const cabColors = [C.coral, C.teal, C.plum]
export const CABINETS: Cabinet[] = featured.map((p, i) => ({
  id: "project-" + slug(p.title),
  title: p.title,
  image: p.image,
  x: -9 - i * 2.6,
  z: -0.4,
  color: cabColors[i % cabColors.length],
  card: {
    kicker: "Arcade · featured",
    title: p.title,
    subtitle: p.technologies.join(" · "),
    body: [p.description],
    bullets: p.highlights,
    image: p.image,
    links: [...(p.liveUrl ? [{ label: "Play it live", href: p.liveUrl }] : []), ...(p.githubUrl ? [{ label: "Source", href: p.githubUrl }] : [])],
    color: cabColors[i % cabColors.length],
  },
}))
export const ARCHIVE = archive
export const BILLBOARD = { x: -12.5, z: -7.5 }

// ── Skills: collectibles ──────────────────────────────────────────
export const GEM_SPOTS: [number, number][] = [
  [4, 2.2], [-6, 9], [15, 7], [-17, 4], [6, -13], [-8, -13], [21, -4], [-21, -8], [-3, 17], [12, 17], [26, 9],
]
export const SKILLS = toolkit.map((name, i) => ({ id: "skill-" + slug(name), name, x: GEM_SPOTS[i % GEM_SPOTS.length][0], z: GEM_SPOTS[i % GEM_SPOTS.length][1] }))

// ── The rest of the landmarks ─────────────────────────────────────
export const HOUSE = { x: 0, z: -7, w: 5, d: 4 }
export const WORKSHOP = { x: 11, z: -10, w: 4, d: 3, trackZ: -5.6 }
export const MAILBOX = { x: -6, z: 12 }
export const DOCK = { x: 0, z0: 29.5, z1: 37, w: 2.4 }
export const DUCK = { x: 2.4, z: 36.2 }
export const SIGNPOST = { x: -3.4, z: 3.6 }

export const ABOUT_CARD: Card = {
  kicker: "The about house",
  title: "Hi, I'm " + site.name.split(" ")[0] + ".",
  subtitle: site.jobTitle + " at " + site.employer + " · Jakarta",
  image: "/me.jpg",
  body: [
    "I've been building for the web since 2018: teaching and R&D at Bina Nusantara, then four years on Tokopedia's web platform through its move into the TikTok ecosystem, and now product engineering at DANA.",
    "The constant has been the unglamorous parts: bundle size, build time, release quality. Agent teams are the newest tool for exactly that work.",
  ],
  links: [
    { label: "Resume", href: RESUME_URL },
    { label: "Blog", href: "/blog" },
  ],
  color: C.coral,
}

export const WORKSHOP_CARD: Card = {
  kicker: "Bot workshop",
  title: "Agents handle volume. I handle judgment.",
  body: [
    "A one-shot prompt never learns whether its code compiled, passed review, or survived a real device. Loop engineering wires those outcomes back in.",
  ],
  bullets: [...agentRoles.map((r) => r.name + ": " + r.note), "The loop: " + loopStages.map((s) => s.label).join(" → ") + " → back to build if anything fails."],
  links: [{ label: "Read: What is AI loop engineering?", href: "/blog/what-is-ai-loop-engineering" }],
  color: C.teal,
}

export const ARCHIVE_CARD: Card = {
  kicker: "Billboard",
  title: "More things I built",
  bullets: archive.map((p) => p.title + ": " + p.description),
  links: archive.flatMap((p) => (p.liveUrl ? [{ label: p.title, href: p.liveUrl }] : p.githubUrl ? [{ label: p.title, href: p.githubUrl }] : [])),
  color: C.plum,
}

export const CONTACT_CARD: Card = {
  kicker: "Mailbox",
  title: "Say hi!",
  subtitle: "The mailbox is real. Well, the links are.",
  links: [
    { label: "Email", href: "mailto:" + site.email },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/jonathan-gobiel" },
    { label: "GitHub", href: "https://github.com/gobielJonathan" },
    { label: "X / Twitter", href: "https://x.com/gobiel__" },
    { label: "Resume", href: RESUME_URL },
  ],
  color: C.coral,
}

export const DUCK_CARD: Card = {
  kicker: "Secret",
  title: "Quack.",
  subtitle: "You found the rubber duck.",
  body: ["Explain your bug to the duck, out loud, line by line. Half the time it explains itself before you finish. The duck accepts no further questions."],
  color: C.sun,
}

export const SKILLS_CARD = (got: Set<string>): Card => ({
  kicker: "Toolkit · " + got.size + "/" + SKILLS.length + " collected",
  title: got.size === SKILLS.length ? "Toolkit complete!" : "Skills hidden on the island",
  body: [got.size === SKILLS.length ? "You found every gem. That's the whole toolkit." : "Each gem is a skill. Walk into one to pick it up."],
  tags: SKILLS.map((s) => (got.has(s.id) ? "✓ " + s.name : "? ? ?")),
  color: C.plum,
})

export const SPOTS: Spot[] = [
  { id: "about", verb: "Knock", x: HOUSE.x, z: HOUSE.z + HOUSE.d / 2 + 1.1, r: 2.1, card: ABOUT_CARD },
  { id: "workshop", verb: "Peek in", x: WORKSHOP.x, z: WORKSHOP.trackZ + 0.6, r: 2.8, card: WORKSHOP_CARD },
  ...MILESTONES.map((m) => ({ id: m.id, verb: "Read sign", x: m.x, z: MILESTONE_Z + 1, r: 1.9, card: m.card })),
  ...CABINETS.map((c) => ({ id: c.id, verb: "Play", x: c.x, z: c.z + 1.5, r: 1.5, card: c.card })),
  { id: "billboard", verb: "Read", x: BILLBOARD.x, z: BILLBOARD.z + 2.2, r: 2.4, card: ARCHIVE_CARD },
  { id: "mailbox", verb: "Open mail", x: MAILBOX.x, z: MAILBOX.z + 0.9, r: 1.8, card: CONTACT_CARD },
  { id: "duck", verb: "Pat duck", x: DOCK.x, z: DOCK.z1 - 0.8, r: 2.2, card: DUCK_CARD },
]
