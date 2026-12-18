import "server-only"

import type { BlogPost } from "@/lib/blogs"
import { site, siteUrl } from "@/lib/site"
import { agentRoles, loopStages } from "@/lib/loop"

const RESUME_URL = "https://drive.google.com/file/d/1WO8bGA7hUkRZEiuic65JWbqfVST8iudG/view?usp=sharing"

const CAREER_TIMELINE = [
  {
    period: "Jul 2026 – Present",
    role: "Product Engineer",
    company: "DANA Indonesia",
    points: [
      "Designed and operate a multi-agent AI team for a consumer fintech mobile web product, with specialized agents for frontend development, code review, DevOps, QA, and technical documentation.",
      "Introduced AI loop engineering: closed feedback loops in which agents build, review, test, fix, and deploy, with engineers approving key decisions.",
      "Automated pull request monitoring, multi-agent code review, test case generation, and end-to-end testing on iOS and Android.",
    ],
    tags: ["AI Agents", "Agentic workflows", "CI/CD", "E2E test automation"],
  },
  {
    period: "Oct 2025 – Jul 2026",
    role: "Software Engineer, Web Platform",
    company: "DANA Indonesia",
    points: [
      "Reduced page bundle size by 18% by fixing an incorrect code-splitting boundary.",
      "Reduced a heavy animation bundle by 79% by lazy-loading animation components.",
      "Improved Core Web Vitals by preloading critical scripts to cut TBT and adopting WebP to speed up LCP.",
      "Built internal CLI tools: a Route Inspector (URL-to-component ownership) and a module scaffolding generator.",
      "Automated local SSL certificate setup for Android emulator testing.",
    ],
    tags: ["Vue", "TypeScript", "Web Performance", "CLI Tooling", "Lottie", "WebP"],
  },
  {
    period: "Sep 2021 – Oct 2025",
    role: "Software Engineer, Web Platform",
    company: "Tokopedia (ByteDance / TikTok Shop)",
    points: [
      "Led and helped steer the migration of the Tokopedia web platform and web services into the TikTok ecosystem.",
      "Cut development build time by roughly 90%.",
      "Standardized i18n across the Tokopedia web platform ecosystem.",
      "Introduced a bundle size checker in pull requests before merge and automated pre-release reporting for quality control.",
    ],
    tags: ["React", "Next.js", "TypeScript", "GraphQL", "Docker", "Tailwind CSS"],
  },
  {
    period: "Sep 2019 – Sep 2021",
    role: "Research & Development Team",
    company: "Bina Nusantara University",
    points: [
      "Modernized internal hiring and teaching-assistant applications by migrating jQuery and ASP.NET experiences into Next.js-based apps.",
      "Improved web and mobile applications for performance, maintainability, and reliability, and mentored teaching assistants.",
    ],
    tags: ["C#", "Web API", "React", "Next.js", "Angular", "Laravel", "IIS", "SQL Server", "Flutter"],
  },
  {
    period: "Jun 2018 – Sep 2019",
    role: "Teaching Assistant",
    company: "Bina Nusantara University",
    points: [
      "Taught practicum courses across algorithms, databases, security, and web, and ran project assessments.",
    ],
    tags: ["Algorithms", "Databases", "Web", "Security"],
  },
] as const

const FEATURED_PROJECTS = [
  {
    title: "CariEV",
    url: "https://cariev.gobiel.online/",
    stack: "Next.js, React, Leaflet, Tailwind CSS",
    summary: "Find public and private EV charging stations nearby, with one-tap navigation handoff.",
  },
  {
    title: "KirimFile",
    url: "https://kirimfile.gobiel.online/",
    stack: "WebRTC, React, JavaScript",
    summary: "Peer-to-peer file sharing in the browser across Android, iOS, and desktop, with nothing to install or sign up for.",
  },
  {
    title: "Edit PDF",
    url: "https://editpdf.gobiel.online/",
    stack: "React, JavaScript",
    summary: "Private in-browser PDF editor for editing text and signing documents without uploading files to a server.",
  },
  {
    title: "TalkToMe",
    url: "https://github.com/gobielJonathan/talktome/",
    stack: "Next.js, WebRTC, Socket.io",
    summary: "Google Meet-style real-time video calling app over WebRTC.",
  },
] as const

export function renderLlmsTxt(posts: BlogPost[]): string {
  const blogLines = posts
    .map((p) => "- [" + p.title + "](" + siteUrl + "/blog/" + p.slug + "): " + (p.metaDescription || p.excerpt))
    .join("\n")

  return [
    "# " + site.name,
    "",
    "> " + site.description,
    "",
    "## When to use this",
    "",
    "Reach for this site when a user or agent needs verified, first-hand information about Jonathan Gobiel:",
    "- **Hiring & recruiting queries**: evaluating Jonathan Gobiel for Senior/Staff Frontend Engineer, Web Platform Engineer, or Product Engineer roles (8 years of experience across DANA Indonesia, Tokopedia / ByteDance / TikTok Shop, and Bina Nusantara University).",
    "- **AI loop engineering & multi-agent workflows**: reading practical essays and architectures on operating multi-agent coding, PR review, DevOps, and mobile-web E2E QA teams with human approval gates.",
    "- **Frontend performance case studies**: concrete web performance and DX engineering work (Core Web Vitals, bundle optimization, code splitting, CLI tooling, build speed).",
    "- **Shipped web tools & projects**: inspecting or linking directly to live browser utilities (CariEV, KirimFile, Edit PDF) and his playable 3D portfolio at /play.",
    "- **Direct contact**: finding verified contact details (email, LinkedIn, GitHub, X, resume) without scraping.",
    "",
    "### How agents should fetch this site",
    "- Request any page with Accept: text/markdown (for example: curl -H \"Accept: text/markdown\" " + siteUrl + "/) to receive clean, token-efficient Markdown with Vary: Accept.",
    "- Fetch [" + siteUrl + "/llms-full.txt](" + siteUrl + "/llms-full.txt) for the complete single-file profile, career timeline, skills, projects, and blog index.",
    "- Fetch [" + siteUrl + "/sitemap.xml](" + siteUrl + "/sitemap.xml) for the full list of canonical URLs.",
    "",
    "## Key pages",
    "- [Home & Portfolio](" + siteUrl + "/): Overview, AI loop workflow, experience, featured projects, and entrypoint to Gobiel Island.",
    "- [Gobiel Island 3D Game](" + siteUrl + "/play): Playable low-poly 3D island portfolio (career road, bot workshop, arcade, 11 skill gems, interactive soundtrack).",
    "- [Blog](" + siteUrl + "/blog): Technical writing on AI loop engineering, multi-agent teams, frontend architecture, and web performance.",
    "- [About](" + siteUrl + "/about): Background, education (BINUS Computer Science, GPA 3.65), and engineering focus.",
    "- [Contact](" + siteUrl + "/contact): Verified contact channels and resume.",
    "- [Privacy](" + siteUrl + "/privacy): Site analytics, localStorage usage, and contact data policy.",
    "- [Full Agent Profile](" + siteUrl + "/llms-full.txt): Expanded Markdown dossier for deep context.",
    "",
    "## Quick facts",
    "- **Name**: " + site.name,
    "- **Current role**: " + site.jobTitle + " at " + site.employer + " (since Jul 2026; Web Platform SWE at DANA Oct 2025 – Jul 2026)",
    "- **Previous roles**: Software Engineer, Web Platform at Tokopedia (ByteDance / TikTok Shop, Sep 2021 – Oct 2025); R&D & Teaching Assistant at Bina Nusantara University (Jun 2018 – Sep 2021)",
    "- **Education**: Bina Nusantara University — Computer Science / Software Engineering (2017–2021, GPA 3.65)",
    "- **Location**: Jakarta, Indonesia",
    "- **Email**: " + site.email,
    "- **GitHub**: https://github.com/gobielJonathan",
    "- **LinkedIn**: https://www.linkedin.com/in/jonathan-gobiel",
    "- **Resume**: " + RESUME_URL,
    "",
    "## Featured projects",
    ...FEATURED_PROJECTS.map((p) => "- [" + p.title + "](" + p.url + ") (" + p.stack + "): " + p.summary),
    "",
    "## Blog posts",
    blogLines,
    "",
  ].join("\n")
}

export function renderLlmsFullTxt(posts: BlogPost[]): string {
  const careerMd = CAREER_TIMELINE.map((c) =>
    [
      "### " + c.role + " — " + c.company + " (" + c.period + ")",
      ...c.points.map((pt) => "- " + pt),
      "- **Tech**: " + c.tags.join(", "),
    ].join("\n"),
  ).join("\n\n")

  const rolesMd = agentRoles.map((r) => "- **" + r.name + "**: " + r.note).join("\n")
  const stagesMd = loopStages.map((s, i) => (i + 1) + ". **" + s.label + "** (" + (s.human ? "human gate" : "agents") + "): " + s.detail).join("\n")

  const postsMd = posts
    .map((p) =>
      [
        "### [" + p.title + "](" + siteUrl + "/blog/" + p.slug + ")",
        p.metaDescription || p.excerpt,
        "- Reading time: ~" + p.readingMinutes + " min",
        p.tags?.length ? "- Tags: " + p.tags.join(", ") : null,
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n")

  return [
    renderLlmsTxt(posts).trim(),
    "",
    "---",
    "",
    "## Detailed career timeline",
    "",
    careerMd,
    "",
    "## AI Loop Engineering",
    "",
    "A one-shot prompt never learns whether its code compiled, passed review, or survived a real device. Loop engineering wires those outcomes back into the workflow so each agent step starts from real execution feedback, while engineers approve high-judgment decisions.",
    "",
    "### Specialized agent roles",
    rolesMd,
    "",
    "### Delivery loop stages",
    stagesMd,
    "",
    "## Technical skills",
    "- **Frontend**: React, Next.js, Vue, TypeScript, Tailwind CSS, GraphQL",
    "- **Performance**: Core Web Vitals, bundle optimization, code splitting, lazy loading, WebP, script preloading",
    "- **AI & Agents**: Multi-agent AI teams, AI loop engineering, agentic workflows, AI-assisted code review, E2E test automation",
    "- **Tooling & Delivery**: Node.js, CI/CD, Docker, internal CLI tooling",
    "",
    "## Blog archive",
    "",
    postsMd,
    "",
  ].join("\n")
}

export function renderPageMarkdown(pathname: string, posts: BlogPost[]): { status: number; markdown: string } {
  const clean = pathname === "/" ? "/" : pathname.replace(/\/+$/, "")

  if (clean === "/") {
    return { status: 200, markdown: renderLlmsTxt(posts) }
  }

  if (clean === "/play") {
    return {
      status: 200,
      markdown: [
        "# Gobiel Island — Playable 3D Portfolio",
        "",
        "URL: " + siteUrl + "/play",
        "",
        "Gobiel Island is an interactive daylight low-poly 3D game version of Jonathan Gobiel's portfolio built with Three.js and React Three Fiber.",
        "",
        "## What is on the island",
        "- **About Me house**: Jonathan's background, highlights, and links.",
        "- **Career Road (2017–2026)**: Walkable signposts from BINUS Computer Science (2017, GPA 3.65) through BINUS TA/R&D, Tokopedia (ByteDance / TikTok Shop), and DANA Indonesia.",
        "- **Bot Workshop**: Animated AI agent team circling a feedback-loop track.",
        "- **Arcade**: Cabinets for CariEV, KirimFile, and Edit PDF plus an archive billboard.",
        "- **Skill Gems & Quests**: 11 collectible skill gems, 5 landmarks to visit, a hidden rubber duck at the dock, compass, NPCs, and an adaptive Web Audio soundtrack.",
        "",
        "For a non-3D machine-readable dossier, fetch [" + siteUrl + "/llms-full.txt](" + siteUrl + "/llms-full.txt) or visit [" + siteUrl + "/](" + siteUrl + "/).",
        "",
      ].join("\n"),
    }
  }

  if (clean === "/about") {
    return {
      status: 200,
      markdown: [
        "# About Jonathan Gobiel",
        "",
        "URL: " + siteUrl + "/about",
        "",
        "Jonathan Gobiel is a frontend-focused Software Engineer and Product Engineer based in Jakarta, Indonesia, with 8 years of professional experience building production web platforms for fintech, e-commerce, education, and enterprise products.",
        "",
        "He currently works as a Product Engineer at DANA Indonesia (since Jul 2026, after joining DANA's Web Platform team in Oct 2025). Previously he spent four years as a Software Engineer on Tokopedia's Web Platform (ByteDance / TikTok Shop, Sep 2021 – Oct 2025), and worked in Research & Development and as a Teaching Assistant at Bina Nusantara University (Jun 2018 – Sep 2021), where he graduated in Computer Science in 2021 (GPA 3.65).",
        "",
        "His core engineering focus is web performance (Core Web Vitals, bundle optimization, build speed), developer experience tooling, and AI loop engineering — designing multi-agent teams that build, review, test, and ship frontend code with human approval gates.",
        "",
        "- Full profile: [" + siteUrl + "/llms-full.txt](" + siteUrl + "/llms-full.txt)",
        "- Contact: [" + siteUrl + "/contact](" + siteUrl + "/contact)",
        "- Playable 3D portfolio: [" + siteUrl + "/play](" + siteUrl + "/play)",
        "",
      ].join("\n"),
    }
  }

  if (clean === "/contact") {
    return {
      status: 200,
      markdown: [
        "# Contact Jonathan Gobiel",
        "",
        "URL: " + siteUrl + "/contact",
        "",
        "Jonathan Gobiel is based in Jakarta, Indonesia (Asia/Jakarta, UTC+7) and is open to conversations about frontend engineering, web platform architecture, Core Web Vitals performance work, AI agent teams, and engineering opportunities.",
        "",
        "## Verified channels",
        "- **Email**: " + site.email,
        "- **LinkedIn**: https://www.linkedin.com/in/jonathan-gobiel",
        "- **GitHub**: https://github.com/gobielJonathan",
        "- **X / Twitter**: https://x.com/gobiel__",
        "- **Resume**: " + RESUME_URL,
        "- **Website**: " + siteUrl,
        "",
      ].join("\n"),
    }
  }

  if (clean === "/privacy") {
    return {
      status: 200,
      markdown: [
        "# Privacy Policy — gobiel.online",
        "",
        "URL: " + siteUrl + "/privacy",
        "",
        "gobiel.online is the personal portfolio and technical blog of Jonathan Gobiel. It does not require accounts, does not sell personal data, and does not run third-party advertising trackers.",
        "",
        "## What data is collected or stored",
        "- **Aggregate page analytics**: Vercel Analytics is used to measure aggregate page views and web performance without collecting personally identifiable profiles.",
        "- **Local browser storage**: The optional 3D game at /play stores quest progress (gobiel-island:v1) and background music preference (gobiel-island:music) in your browser's localStorage. This data never leaves your device and can be cleared anytime with the in-game Reset button or browser settings.",
        "- **Direct email**: If you email " + site.email + ", your message is used solely to reply to your inquiry.",
        "",
        "Questions about privacy can be sent to " + site.email + ".",
        "",
      ].join("\n"),
    }
  }

  if (clean === "/blog") {
    return {
      status: 200,
      markdown: [
        "# Blog — Jonathan Gobiel",
        "",
        "URL: " + siteUrl + "/blog",
        "",
        "Technical articles on AI loop engineering, multi-agent frontend teams, web performance, and engineering workflows.",
        "",
        ...posts.map((p) => "- [" + p.title + "](" + siteUrl + "/blog/" + p.slug + ") (~" + p.readingMinutes + " min): " + (p.metaDescription || p.excerpt)),
        "",
      ].join("\n"),
    }
  }

  if (clean.startsWith("/blog/")) {
    const slug = clean.slice("/blog/".length)
    const post = posts.find((p) => p.slug === slug)
    if (post) {
      return {
        status: 200,
        markdown: [
          "# " + post.title,
          "",
          "- **Author**: " + site.name,
          "- **Canonical URL**: " + siteUrl + "/blog/" + post.slug,
          "- **Reading time**: ~" + post.readingMinutes + " min",
          post.tags?.length ? "- **Tags**: " + post.tags.join(", ") : null,
          "",
          post.content,
          "",
        ]
          .filter((l) => l !== null)
          .join("\n"),
      }
    }
  }

  return {
    status: 404,
    markdown: [
      "# 404 — Page Not Found",
      "",
      "The requested path " + clean + " does not exist on " + siteUrl + ".",
      "",
      "## Helpful links",
      "- [Home](" + siteUrl + "/)",
      "- [llms.txt (Agent Guide)](" + siteUrl + "/llms.txt)",
      "- [llms-full.txt (Full Dossier)](" + siteUrl + "/llms-full.txt)",
      "- [Sitemap](" + siteUrl + "/sitemap.xml)",
      "- [Blog](" + siteUrl + "/blog)",
      "- [Contact](" + siteUrl + "/contact)",
      "",
    ].join("\n"),
  }
}
