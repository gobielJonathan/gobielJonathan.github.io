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
  stone: "#c9b8a0",
} as const

export const RESUME_URL = "https://drive.google.com/file/d/1WO8bGA7hUkRZEiuic65JWbqfVST8iudG/view?usp=sharing"
export const EMAIL = "jonathangobiel13@gmail.com"
export const LINKEDIN = "https://www.linkedin.com/in/jonathan-gobiel"
export const GITHUB = "https://github.com/gobielJonathan"

export type Link = { label: string; href: string }
export type Section = { title: string; items: string[] }
export type Card = {
  kicker: string
  title: string
  subtitle?: string
  period?: string
  body?: string[]
  bullets?: string[]
  sections?: Section[]
  tags?: string[]
  links?: Link[]
  image?: string
  color: string
}

/** The five places the "visit" quest counts. */
export type PlaceId = "about" | "career" | "workshop" | "arcade" | "mailbox"
export const PLACES: { id: PlaceId; label: string; x: number; z: number }[] = [
  { id: "about", label: "About Me house", x: 0, z: -3.9 },
  { id: "career", label: "Career Road", x: 7, z: 2.9 },
  { id: "workshop", label: "Bot Workshop", x: 11, z: -5 },
  { id: "arcade", label: "Arcade", x: -11.6, z: 1.3 },
  { id: "mailbox", label: "Mailbox", x: -6, z: 12.9 },
]

/** Something you can walk up to and press E on. peek is what the prompt shows on approach. */
export type Spot = { id: string; verb: string; peek: string; x: number; z: number; r: number; card: Card; place?: PlaceId }

export const ISLAND_R = 30.5
export const SPAWN = { x: 0, z: 5 }

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

// ── Career road: oldest → newest, walking east. Facts from the CV and the site only. ──
export type Milestone = { id: string; year: string; headline: string; place: string; x: number; card: Card; now?: boolean }
const roadRaw: Omit<Milestone, "x">[] = [
  {
    id: "m-2017-binus",
    year: "2017",
    headline: "Started CS degree",
    place: "BINUS University",
    card: {
      kicker: "Career road · 2017",
      title: "Started Computer Science",
      subtitle: "Bina Nusantara University (BINUS)",
      period: "2017 – 2021",
      body: ["2017 is where it starts: a Computer Science / Software Engineering degree at Bina Nusantara University."],
      bullets: ["Computer Science / Software Engineering background", "Finished in 2021 with a GPA (IPK) of 3.65"],
      color: C.sun,
    },
  },
  {
    id: "m-2018-ta",
    year: "2018",
    headline: "Teaching Assistant",
    place: "First job · BINUS",
    card: {
      kicker: "Career road · 2018",
      title: "First job: Teaching Assistant",
      subtitle: "Bina Nusantara University",
      period: "Jun 2018 – Sep 2019",
      body: ["2018: started teaching practicum classes while still a student."],
      bullets: ["Taught practicum courses across algorithms, databases, security, and web, and ran project assessments."],
      color: C.sun,
    },
  },
  {
    id: "m-2019-rnd",
    year: "2019",
    headline: "Joined the R&D team",
    place: "BINUS University",
    card: {
      kicker: "Career road · 2019",
      title: "Research & Development team",
      subtitle: "Bina Nusantara University",
      period: "Sep 2019 – Sep 2021",
      body: ["2019: moved from teaching into building the university's internal web and mobile apps."],
      bullets: [
        "Modernized internal hiring and teaching-assistant applications by migrating jQuery and ASP.NET experiences into Next.js-based apps.",
        "Improved web and mobile applications for performance, maintainability and reliability.",
        "Mentored teaching assistants during R&D delivery work.",
      ],
      tags: ["C#", "Web API", "React", "Next.js", "Angular", "Laravel", "IIS", "SQL Server", "Flutter"],
      color: C.sun,
    },
  },
  {
    id: "m-2021-grad",
    year: "2021",
    headline: "Graduated · GPA 3.65",
    place: "BINUS Computer Science",
    card: {
      kicker: "Career road · 2021",
      title: "Graduated from BINUS",
      subtitle: "Computer Science / Software Engineering",
      period: "2021",
      body: ["2021: finished the degree with a GPA (IPK) of 3.65, and moved into industry the same year."],
      color: C.sun,
    },
  },
  {
    id: "m-2021-tokopedia",
    year: "2021",
    headline: "Software Engineer",
    place: "Tokopedia · TikTok Shop",
    card: {
      kicker: "Career road · 2021 – 2025",
      title: "Software Engineer, Web Platform",
      subtitle: "Tokopedia (ByteDance / TikTok Shop)",
      period: "Sep 2021 – Oct 2025",
      body: ["2021 – 2025: four years on Tokopedia's web platform, including its move into the TikTok ecosystem."],
      bullets: [
        "Led the migration of the Tokopedia web platform into the TikTok ecosystem.",
        "Migrated Tokopedia web services into the TikTok ecosystem, keeping compatibility and operational continuity.",
        "Cut development build time by roughly 90%.",
        "Standardized i18n across the Tokopedia web platform ecosystem.",
        "Introduced a bundle size checker in pull requests before merge.",
        "Implemented automation reporting before release for quality control.",
      ],
      tags: ["React", "Next.js", "TypeScript", "GraphQL", "Docker", "Tailwind CSS"],
      color: C.sun,
    },
  },
  {
    id: "m-2025-dana",
    year: "2025",
    headline: "Web Platform Engineer",
    place: "DANA Indonesia",
    card: {
      kicker: "Career road · 2025",
      title: "Software Engineer, Web Platform",
      subtitle: "DANA Indonesia",
      period: "Oct 2025 – Jul 2026",
      body: ["2025: joined DANA's web platform, focused on performance and developer tooling."],
      bullets: [
        "Reduced page bundle size by 18% by fixing an incorrect code-splitting boundary.",
        "Reduced a heavy animation bundle by 79% by lazy-loading animation components.",
        "Improved Core Web Vitals: preloaded critical scripts to cut TBT and adopted WebP to speed up LCP.",
        "Built two internal CLI tools: a Route Inspector (URL-to-component ownership) and a module scaffolding generator.",
        "Automated local SSL certificate setup, removing a blocker for Android emulator testing.",
      ],
      tags: ["Vue", "TypeScript", "Web Performance", "CLI Tooling", "Lottie", "WebP"],
      color: C.sun,
    },
  },
  {
    id: "m-2026-pe",
    year: "2026",
    headline: "Product Engineer · NOW",
    place: "DANA Indonesia",
    now: true,
    card: {
      kicker: "Career road · now",
      title: "Product Engineer",
      subtitle: "DANA Indonesia",
      period: "Jul 2026 – now",
      body: ["2026, today: building a consumer fintech mobile web product with a team of AI agents, with engineers approving key decisions."],
      bullets: [
        "Designed and operate a multi-agent AI team with specialized agents for frontend development, code review, DevOps, QA and technical documentation.",
        "Introduced AI loop engineering: closed feedback loops in which agents build, review, test, fix and deploy.",
        "Automated pull request monitoring, multi-agent code review, test case generation and end-to-end testing on iOS and Android.",
      ],
      tags: ["AI Agents", "Agentic workflows", "CI/CD", "E2E test automation"],
      color: C.coral,
    },
  },
]
export const MILESTONES: Milestone[] = roadRaw.map((m, i) => ({ ...m, x: 7 + i * 3.5 }))
export const ROAD_Z = 3.2
export const MILESTONE_Z = 1.6
export const ROAD_SIGN = { x: 4.4, z: 0.9 }

// ── Arcade: featured projects as cabinets, the rest on a billboard ─
const PROBLEMS: Record<string, string> = {
  CariEV: "EV drivers need to find a nearby public or private charger, then get directions without searching again in another app.",
  KirimFile: "Moving a file between a phone and a laptop usually means installing an app or signing up for something.",
  "Edit PDF": "Editing or signing a PDF usually means uploading a private document to someone else's server.",
}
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
    kicker: "Arcade · featured project",
    title: p.title,
    subtitle: p.description,
    image: p.image,
    sections: [
      ...(PROBLEMS[p.title] ? [{ title: "The problem", items: [PROBLEMS[p.title]] }] : []),
      ...(p.highlights?.length ? [{ title: "What it does", items: p.highlights }] : []),
    ],
    tags: p.technologies,
    links: [...(p.liveUrl ? [{ label: "Play it live", href: p.liveUrl }] : []), ...(p.githubUrl ? [{ label: "Source", href: p.githubUrl }] : [])],
    color: cabColors[i % cabColors.length],
  },
}))
export const ARCHIVE = archive
export const BILLBOARD = { x: -12.5, z: -7.5 }

// ── Skills: collectibles, grouped like the CV ─────────────────────
export const GEM_SPOTS: [number, number][] = [
  [4, 2.2], [-6, 9], [15, 7], [-17, 4], [6, -13], [-8, -13], [21, -4], [-21, -8], [-3, 17], [12, 17], [26, 9],
]
const GROUP_OF: Record<string, string> = {
  "AI agent teams": "AI & agents",
  "Loop engineering": "AI & agents",
  "AI code review": "AI & agents",
  "E2E automation": "AI & agents",
  React: "Frontend",
  "Next.js": "Frontend",
  Vue: "Frontend",
  TypeScript: "Frontend",
  "Web performance": "Performance",
  "Node.js": "Delivery & tooling",
  "CI/CD": "Delivery & tooling",
}
export const SKILLS = toolkit.map((name, i) => ({
  id: "skill-" + slug(name),
  name,
  group: GROUP_OF[name] ?? "Delivery & tooling",
  x: GEM_SPOTS[i % GEM_SPOTS.length][0],
  z: GEM_SPOTS[i % GEM_SPOTS.length][1],
}))
/** Extra items from the CV's skills and tech lines, shown next to the gems. */
const SKILL_EXTRAS: Record<string, string[]> = {
  "AI & agents": ["Agentic workflows", "Multi-agent code review"],
  Frontend: ["Tailwind CSS", "GraphQL"],
  Performance: ["Core Web Vitals", "Bundle optimization", "Lazy loading", "WebP"],
  "Delivery & tooling": ["CLI tooling", "Docker"],
}
export const SKILL_GROUPS = ["AI & agents", "Frontend", "Performance", "Delivery & tooling"]

// ── The rest of the landmarks ─────────────────────────────────────
export const HOUSE = { x: 0, z: -7, w: 5, d: 4 }
export const WORKSHOP = { x: 11, z: -10, w: 4, d: 3, trackZ: -5.6 }
export const MAILBOX = { x: -6, z: 12 }
export const SHRINE = { x: -12.5, z: 6.8 }
export const DOCK = { x: 0, z0: 29.5, z1: 37, w: 2.4 }
export const DUCK = { x: 2.4, z: 36.2 }
export const SIGNPOST = { x: -3.4, z: 3.6 }

/** Big title signs that read from a distance. */
export const TITLES: { id: string; title: string; sub: string; x: number; y: number; z: number; color: string }[] = [
  { id: "about", title: "About Me", sub: "who I am", x: HOUSE.x, y: 6.9, z: HOUSE.z, color: C.sun },
  { id: "career", title: "Career Road", sub: "2017 → now", x: ROAD_SIGN.x, y: 3.5, z: ROAD_SIGN.z, color: C.sun },
  { id: "workshop", title: "Bot Workshop", sub: "my AI agent team", x: WORKSHOP.x, y: 4.6, z: WORKSHOP.z, color: C.teal },
  { id: "arcade", title: "Arcade", sub: "featured projects", x: -6.4, y: 3.4, z: -1.6, color: C.coral },
  { id: "skills", title: "Skill Gems", sub: "my toolkit · find 11", x: SHRINE.x, y: 3.7, z: SHRINE.z, color: C.plum },
  { id: "mailbox", title: "Mailbox", sub: "contact me", x: MAILBOX.x, y: 3.1, z: MAILBOX.z, color: C.coral },
]

/** Little islanders with speech bubbles. */
export const NPCS = [
  {
    id: "pip",
    kind: "kid" as const,
    x: 2.7,
    z: 6.6,
    color: C.plum,
    lines: ["Hi! I'm Pip. Welcome to Gobiel Island!", "Scroll to take the guided tour…", "…or roam free with WASD.", "11 skill gems are hidden around!"],
    mobileLines: ["Hi! I'm Pip. Welcome to Gobiel Island!", "Swipe up to take the guided tour…", "…or roam free with the stick.", "11 skill gems are hidden around!"],
  },
  {
    id: "qa-bot",
    kind: "bot" as const,
    x: 14.8,
    z: -7,
    color: C.sun,
    lines: ["Beep! I'm a QA bot.", "I run E2E tests on iOS and Android.", "Test failed? Back to build!", "A human approves the merge."],
  },
  {
    id: "cat",
    kind: "cat" as const,
    x: 1.9,
    z: 26.8,
    color: C.sun,
    lines: ["Mrrp.", "Something squeaks at the end of the dock…", "Go on. The duck doesn't bite."],
  },
]

export const ABOUT_CARD: Card = {
  kicker: "About Me · who I am",
  title: "Hi, I'm " + site.name.split(" ")[0] + ".",
  subtitle: "Product Engineer at DANA Indonesia · Jakarta",
  image: "/me.jpg",
  body: [
    "I'm a frontend-focused software engineer with 8 years of professional experience, including 5+ years building production web platforms for fintech, e-commerce, education and enterprise products.",
    "I care about the parts users feel but rarely see: bundle size, build time, Core Web Vitals and release quality. Lately I build that with a team of AI agents.",
  ],
  sections: [
    {
      title: "Highlights",
      items: [
        "AI loop engineering: a multi-agent team that builds, reviews, tests and ships frontend code, with human approval at key steps.",
        "Performance-first: 79% smaller animation bundle, 18% smaller page bundle, ~90% faster dev builds.",
        "Large-scale platform work at DANA and Tokopedia: platform migration, i18n standardization, release quality automation.",
        "20+ shipped projects: real-time video, map discovery, P2P file sharing, PDF editing, landing pages.",
        "Developer experience: route inspection, module scaffolding, local SSL automation, PR bundle-size checks.",
      ],
    },
    {
      title: "Quick facts",
      items: ["Based in Jakarta, Indonesia", "Computer Science at Bina Nusantara University, GPA 3.65", "Before DANA: Tokopedia (ByteDance / TikTok Shop) and BINUS R&D", "Writes about AI loop engineering on the blog"],
    },
  ],
  links: [
    { label: "Resume", href: RESUME_URL },
    { label: "Blog", href: "/blog" },
    { label: "LinkedIn", href: LINKEDIN },
  ],
  color: C.sun,
}

export const WORKSHOP_CARD: Card = {
  kicker: "Bot Workshop · my AI agent team",
  title: "Agents handle volume. I handle judgment.",
  body: ["At DANA I run a team of specialized AI agents. Each bot does one job, and the results loop back until the change is good enough for a human to approve."],
  sections: [
    {
      title: "Who does what",
      items: [
        ...agentRoles.slice(0, 4).map((r) => r.name + ": " + r.note),
        "Architecture agent: plans structure and technical approach before the build starts.",
        ...agentRoles.slice(4).map((r) => r.name + ": " + r.note),
      ],
    },
    { title: "The loop (the track the robots run on)", items: loopStages.map((s) => s.label + ": " + s.detail) },
  ],
  links: [{ label: "Read: What is AI loop engineering?", href: "/blog/what-is-ai-loop-engineering" }],
  color: C.teal,
}

export const ARCHIVE_CARD: Card = {
  kicker: "Arcade billboard",
  title: "More things I built",
  body: ["Client and side projects, beyond the three cabinets."],
  bullets: archive.map((p) => p.title + ": " + p.description + " (" + p.technologies.join(", ") + ")"),
  links: archive.flatMap((p) => (p.liveUrl ? [{ label: p.title, href: p.liveUrl }] : p.githubUrl ? [{ label: p.title, href: p.githubUrl }] : [])),
  color: C.plum,
}

export const CONTACT_CARD: Card = {
  kicker: "Mailbox · contact me",
  title: "Say hi!",
  subtitle: "Happy to talk frontend, web performance, or AI agent teams.",
  sections: [{ title: "Where to find me", items: ["Email: " + EMAIL, "LinkedIn: linkedin.com/in/jonathan-gobiel", "GitHub: gobielJonathan", "Website: gobiel.online"] }],
  links: [
    { label: "Email me", href: "mailto:" + EMAIL },
    { label: "LinkedIn", href: LINKEDIN },
    { label: "GitHub", href: GITHUB },
    { label: "X / Twitter", href: "https://x.com/gobiel__" },
    { label: "Resume", href: RESUME_URL },
  ],
  color: C.coral,
}

export const DUCK_CARD: Card = {
  kicker: "Secret found",
  title: "Quack.",
  subtitle: "You found the rubber duck.",
  body: ["Explain your bug to the duck, out loud, line by line. Half the time it explains itself before you finish. The duck accepts no further questions."],
  color: C.sun,
}

export const SKILLS_CARD = (got: Set<string>): Card => ({
  kicker: "Skill Gems · " + got.size + "/" + SKILLS.length + " found",
  title: got.size === SKILLS.length ? "Toolkit complete!" : "My toolkit",
  body: [got.size === SKILLS.length ? "You found every gem. That's the whole toolkit." : "Each gem on the island is a skill. ✓ marks the ones you've picked up; walk into the rest to collect them."],
  sections: SKILL_GROUPS.map((g) => ({
    title: g,
    items: [...SKILLS.filter((s) => s.group === g).map((s) => s.name + (got.has(s.id) ? "  ✓" : "  (gem)")), ...(SKILL_EXTRAS[g] ?? [])],
  })),
  color: C.plum,
})

export const REWARD_CARD: Card = {
  kicker: "All quests complete",
  title: "You know Jonathan now!",
  subtitle: "Every place visited, every gem found, and the duck says hi.",
  body: [
    "Short version: Product Engineer at DANA Indonesia, 4 years on Tokopedia's web platform before that, and a Computer Science graduate of BINUS. Performance nerd, AI agent team builder.",
    "If that sounds useful for your team, the CV has the details.",
  ],
  links: [
    { label: "Open my CV", href: RESUME_URL },
    { label: "Email me", href: "mailto:" + EMAIL },
    { label: "LinkedIn", href: LINKEDIN },
    { label: "GitHub", href: GITHUB },
  ],
  color: C.teal,
}

export const SPOTS: Spot[] = [
  { id: "about", place: "about", verb: "Knock", peek: "About Me: who I am", x: HOUSE.x, z: HOUSE.z + HOUSE.d / 2 + 1.1, r: 2.1, card: ABOUT_CARD },
  { id: "workshop", place: "workshop", verb: "Peek in", peek: "Bot Workshop: my AI agent team", x: WORKSHOP.x, z: WORKSHOP.trackZ + 0.6, r: 2.8, card: WORKSHOP_CARD },
  ...MILESTONES.map((m) => ({ id: m.id, place: "career" as const, verb: "Read sign", peek: m.year + " · " + m.card.title, x: m.x, z: MILESTONE_Z + 1.3, r: 1.7, card: m.card })),
  ...CABINETS.map((c) => ({ id: c.id, place: "arcade" as const, verb: "Play", peek: c.title + ": " + c.card.subtitle, x: c.x, z: c.z + 1.5, r: 1.3, card: c.card })),
  { id: "billboard", place: "arcade", verb: "Read", peek: "More things I built", x: BILLBOARD.x, z: BILLBOARD.z + 2.2, r: 2.2, card: ARCHIVE_CARD },
  { id: "skills", verb: "Check toolkit", peek: "Skill Gems: my toolkit", x: SHRINE.x, z: SHRINE.z - 1.6, r: 1.7, card: SKILLS_CARD(new Set()) },
  { id: "mailbox", place: "mailbox", verb: "Open mail", peek: "Mailbox: contact me", x: MAILBOX.x, z: MAILBOX.z + 0.9, r: 1.8, card: CONTACT_CARD },
  { id: "duck", verb: "Pat duck", peek: "A rubber duck?", x: DOCK.x, z: DOCK.z1 - 0.8, r: 2.2, card: DUCK_CARD },
]
