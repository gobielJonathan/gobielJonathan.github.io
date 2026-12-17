import { companies } from "@/components/experience"
import { featured, archive } from "@/components/projects"
import { toolkit } from "@/components/about"
import { agentRoles, loopStages } from "@/lib/loop"
import { site } from "@/lib/site"

export type HallId = "entrance" | "about" | "experience" | "projects" | "skills" | "contact"
export type ExhibitKind = "frame" | "crystal" | "loop" | "duck" | "door" | "sign"
export type Vec3 = [number, number, number]

export type ExhibitLink = { label: string; href: string }

export type Exhibit = {
  id: string
  hall: HallId
  kind: ExhibitKind
  kicker: string
  title: string
  subtitle?: string
  period?: string
  body?: string[]
  bullets?: string[]
  tags?: string[]
  links?: ExhibitLink[]
  image?: string
  accent: string
  /** Text printed on the 3D card (defaults to bullets/body). */
  cardLines?: string[]
  pos: Vec3
  /** Rotation around Y. The exhibit faces along (sin rotY, 0, cos rotY). */
  rotY: number
  /** World size of the exhibit face, used for framing the camera. */
  size: [number, number]
  highlight?: boolean
}

export type Stop = { id: HallId; label: string; short: string; numeral: string; pos: Vec3; look: Vec3; accent: string }

export const RESUME_URL = "https://drive.google.com/file/d/1WO8bGA7hUkRZEiuic65JWbqfVST8iudG/view?usp=sharing"
export const HERO_LINE =
  "I'm a frontend and product engineer at DANA Indonesia. I design multi-agent bot teams that build, review, test, and fix frontend code in closed feedback loops, with engineers approving the calls that matter."

export const HALL_ACCENT: Record<HallId, string> = {
  entrance: "#d9b26f",
  about: "#e0a96d",
  experience: "#7aa2f7",
  projects: "#5fd4a8",
  skills: "#c792ea",
  contact: "#f7768e",
}

/** Guided camera stops, in walking order. The corridor runs along -Z. */
export const STOPS: Stop[] = [
  { id: "entrance", label: "Museum entrance", short: "Entrance", numeral: "", pos: [0, 2.3, 20], look: [0, 5.6, -4], accent: HALL_ACCENT.entrance },
  { id: "about", label: "About", short: "About", numeral: "I", pos: [0, 1.7, -7], look: [0, 2.1, -20], accent: HALL_ACCENT.about },
  { id: "experience", label: "Experience", short: "Experience", numeral: "II", pos: [0, 1.7, -33], look: [0, 1.9, -48], accent: HALL_ACCENT.experience },
  { id: "projects", label: "Projects", short: "Projects", numeral: "III", pos: [0, 1.7, -61], look: [0, 2.0, -76], accent: HALL_ACCENT.projects },
  { id: "skills", label: "Skills", short: "Skills", numeral: "IV", pos: [0, 1.7, -89], look: [0, 1.7, -104], accent: HALL_ACCENT.skills },
  { id: "contact", label: "Contact & exit", short: "Exit", numeral: "V", pos: [0, 1.7, -117], look: [0, 2.3, -136], accent: HALL_ACCENT.contact },
]

/** Hall extents along Z: [start, end] (start > end). */
export const HALLS: { id: Exclude<HallId, "entrance">; z0: number; z1: number }[] = [
  { id: "about", z0: -4, z1: -30 },
  { id: "experience", z0: -30, z1: -58 },
  { id: "projects", z0: -58, z1: -86 },
  { id: "skills", z0: -86, z1: -114 },
  { id: "contact", z0: -114, z1: -136 },
]

export const HALL_W = 14
export const HALL_H = 7
const LEFT = -HALL_W / 2 + 0.06
const RIGHT = HALL_W / 2 - 0.06
const FACE_RIGHT = Math.PI / 2 // on the left wall, facing +X
const FACE_LEFT = -Math.PI / 2 // on the right wall, facing -X

const exhibits: Exhibit[] = []

// ── Hall I · About ───────────────────────────────────────────────
exhibits.push(
  {
    id: "portrait",
    hall: "about",
    kind: "frame",
    kicker: "Hall I · Portrait",
    title: site.name,
    subtitle: site.jobTitle + " · " + site.employer,
    body: [
      "I've been building for the web since 2018: teaching and R&D at Bina Nusantara, then four years on Tokopedia's web platform through its move into the TikTok ecosystem, and now product engineering at DANA.",
    ],
    tags: ["Jakarta, Indonesia"],
    image: "/me.jpg",
    accent: HALL_ACCENT.about,
    pos: [LEFT, 2.35, -14],
    rotY: FACE_RIGHT,
    size: [2.2, 2.75],
  },
  {
    id: "about-note",
    hall: "about",
    kind: "frame",
    kicker: "Hall I · About",
    title: "A frontend engineer who started treating AI like infrastructure.",
    body: [
      "I've been building for the web since 2018: teaching and R&D at Bina Nusantara, then four years on Tokopedia's web platform through its move into the TikTok ecosystem, and now product engineering at DANA.",
      "The constant has been the unglamorous parts: bundle size, build time, release quality. Agent teams are the newest tool for exactly that work. I care less about clever prompts and more about the loop around them: what the agent sees, how it gets feedback, and where a human signs off.",
    ],
    cardLines: ["Building for the web since 2018.", "Bundle size, build time, release quality, and now the loop around AI agents."],
    accent: HALL_ACCENT.about,
    pos: [RIGHT, 2.35, -14],
    rotY: FACE_LEFT,
    size: [3.0, 2.25],
  },
  {
    id: "how-i-work",
    hall: "about",
    kind: "frame",
    kicker: "Hall I · How I work",
    title: "Agents handle volume. I handle judgment.",
    body: [
      "A one-shot prompt never learns whether its code compiled, passed review, or survived a real device. Loop engineering wires those outcomes back in, so each agent step starts from what actually happened.",
    ],
    bullets: agentRoles.map((r) => r.name + ": " + r.note),
    cardLines: agentRoles.map((r) => r.name),
    links: [{ label: "Read: What is AI loop engineering?", href: "/blog/what-is-ai-loop-engineering" }],
    accent: HALL_ACCENT.about,
    pos: [LEFT, 2.35, -24],
    rotY: FACE_RIGHT,
    size: [3.0, 2.25],
  },
  {
    id: "loop",
    hall: "about",
    kind: "loop",
    kicker: "Hall I · Installation",
    title: "The delivery loop",
    subtitle: "Fail anywhere, back to build, with the logs attached.",
    bullets: loopStages.map((s) => s.label + ": " + s.detail),
    links: [{ label: "Read the AI loop engineering series", href: "/blog/what-is-ai-loop-engineering" }],
    accent: HALL_ACCENT.about,
    pos: [RIGHT - 2.2, 2.4, -24],
    rotY: FACE_LEFT,
    size: [3.2, 3.2],
  },
)

// ── Hall II · Experience (oldest → newest as you walk in) ────────
type TimelineItem = Omit<Exhibit, "pos" | "rotY" | "size" | "hall" | "kind" | "accent">
const timeline: TimelineItem[] = [
  {
    id: "edu-binus",
    kicker: "Education",
    title: "Computer Science",
    subtitle: "Bina Nusantara University",
    period: "2017 – 2021",
    body: ["Bachelor's studies in Computer Science at BINUS, Jakarta."],
  },
]
const roles = companies.flatMap((c) =>
  c.roles.map((r) => ({
    id: "role-" + (c.name + "-" + r.title).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    kicker: c.name,
    title: r.title,
    subtitle: c.name,
    period: r.period,
    bullets: r.points,
    tags: r.tags,
    highlight: r.highlight,
  })),
)
timeline.push(...roles.reverse())

timeline.forEach((item, i) => {
  const left = i % 2 === 0
  exhibits.push({
    ...item,
    kicker: "Hall II · " + (item.period ?? ""),
    hall: "experience",
    kind: "frame",
    accent: item.highlight ? "#d9b26f" : HALL_ACCENT.experience,
    pos: [left ? LEFT : RIGHT, 2.2, -34 - i * 4],
    rotY: left ? FACE_RIGHT : FACE_LEFT,
    size: [2.7, 2.0],
  })
})

// ── Hall III · Projects ──────────────────────────────────────────
featured.forEach((p, i) => {
  exhibits.push({
    id: "project-" + p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    hall: "projects",
    kind: "frame",
    kicker: "Hall III · Featured work",
    title: p.title,
    subtitle: p.technologies.join(" · "),
    body: [p.description],
    bullets: p.highlights,
    tags: p.technologies,
    image: p.image,
    links: [
      ...(p.liveUrl ? [{ label: "Visit live site", href: p.liveUrl }] : []),
      ...(p.githubUrl ? [{ label: "Source on GitHub", href: p.githubUrl }] : []),
    ],
    accent: HALL_ACCENT.projects,
    pos: [LEFT, 2.45, -64 - i * 8],
    rotY: FACE_RIGHT,
    size: [3.2, 2.0],
  })
})
archive.forEach((p, i) => {
  const col = Math.floor(i / 3)
  const row = i % 3
  exhibits.push({
    id: "archive-" + p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    hall: "projects",
    kind: "frame",
    kicker: "Hall III · Archive",
    title: p.title,
    subtitle: p.technologies.join(" · "),
    body: [p.description],
    tags: p.technologies,
    links: [
      ...(p.liveUrl ? [{ label: "Visit site", href: p.liveUrl }] : []),
      ...(p.githubUrl ? [{ label: "Source on GitHub", href: p.githubUrl }] : []),
    ],
    accent: HALL_ACCENT.projects,
    pos: [RIGHT, 3.55 - row * 1.15, -65 - col * 6.5],
    rotY: FACE_LEFT,
    size: [1.75, 0.98],
  })
})
exhibits.push({
  id: "duck",
  hall: "projects",
  kind: "duck",
  kicker: "Hall III · Unlisted exhibit",
  title: "You found the rubber duck",
  subtitle: "Every engineer's most patient reviewer.",
  body: [
    "Explain the bug to the duck, out loud, line by line. Half the time the bug explains itself before you finish the sentence.",
    "Quack. (There is one more secret in this building.)",
  ],
  accent: "#ffd166",
  pos: [3.2, 0.72, -84.2],
  rotY: -0.4,
  size: [0.7, 0.7],
})

// ── Hall IV · Skills ─────────────────────────────────────────────
const usedIn = (skill: string) => {
  const s = skill.toLowerCase()
  return companies.flatMap((c) =>
    c.roles.filter((r) => (r.tags ?? []).some((t) => t.toLowerCase().includes(s) || s.includes(t.toLowerCase()))).map((r) => r.title + " · " + c.name),
  )
}
toolkit.forEach((skill, i) => {
  const left = i % 2 === 0
  const k = Math.floor(i / 2)
  const where = usedIn(skill)
  exhibits.push({
    id: "skill-" + skill.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    hall: "skills",
    kind: "crystal",
    kicker: "Hall IV · Toolkit",
    title: skill,
    subtitle: i < 4 ? "Current focus" : "Core toolkit",
    bullets: where.length ? where.map((w) => "Used as " + w) : undefined,
    body: where.length ? undefined : ["Part of the everyday toolkit across the work in this museum."],
    accent: HALL_ACCENT.skills,
    pos: [left ? -4.3 : 4.3, 1.75, -90 - k * 4.2 - (left ? 0 : 2.1)],
    rotY: left ? FACE_RIGHT : FACE_LEFT,
    size: [1.2, 1.6],
  })
})

// ── Hall V · Contact & exit ──────────────────────────────────────
const contact: { id: string; title: string; subtitle: string; href: string; label: string; left: boolean; z: number }[] = [
  { id: "contact-github", title: "GitHub", subtitle: "github.com/gobielJonathan", href: "https://github.com/gobielJonathan", label: "Open GitHub", left: true, z: -119 },
  { id: "contact-linkedin", title: "LinkedIn", subtitle: "linkedin.com/in/jonathan-gobiel", href: "https://www.linkedin.com/in/jonathan-gobiel", label: "Open LinkedIn", left: true, z: -127 },
  { id: "contact-x", title: "X / Twitter", subtitle: site.twitterHandle, href: "https://x.com/gobiel__", label: "Open X", left: false, z: -119 },
  { id: "contact-email", title: "Email", subtitle: site.email, href: "mailto:" + site.email, label: "Send an email", left: false, z: -127 },
]
contact.forEach((c) =>
  exhibits.push({
    id: c.id,
    hall: "contact",
    kind: "frame",
    kicker: "Hall V · Say hello",
    title: c.title,
    subtitle: c.subtitle,
    links: [{ label: c.label, href: c.href }],
    cardLines: [c.subtitle],
    accent: HALL_ACCENT.contact,
    pos: [c.left ? LEFT : RIGHT, 2.3, c.z],
    rotY: c.left ? FACE_RIGHT : FACE_LEFT,
    size: [2.4, 1.6],
  }),
)
exhibits.push({
  id: "exit",
  hall: "contact",
  kind: "door",
  kicker: "Exit · Thank you for visiting",
  title: "Before you go",
  subtitle: "Let's build something together.",
  body: [HERO_LINE],
  links: [
    { label: "Email me", href: "mailto:" + site.email },
    { label: "Open resume", href: RESUME_URL },
    { label: "Read the blog", href: "/blog" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/jonathan-gobiel" },
    { label: "GitHub", href: "https://github.com/gobielJonathan" },
  ],
  accent: HALL_ACCENT.contact,
  pos: [0, 2.2, -135.9],
  rotY: 0,
  size: [3.2, 4.4],
})

export const EXHIBITS = exhibits
export const EXHIBIT_MAP: Record<string, Exhibit> = Object.fromEntries(exhibits.map((e) => [e.id, e]))
export const stopIndex = (hall: HallId) => STOPS.findIndex((s) => s.id === hall)
