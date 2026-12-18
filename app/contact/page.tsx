import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, ArrowUpRight, Mail } from "lucide-react"
import { site, siteUrl, jsonLd, personId } from "@/lib/site"

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Jonathan Gobiel via email, LinkedIn, GitHub, or X for frontend engineering, web performance, AI agent workflows, or product engineering opportunities.",
  alternates: { canonical: "/contact" },
}

const RESUME_URL = "https://drive.google.com/file/d/1WO8bGA7hUkRZEiuic65JWbqfVST8iudG/view?usp=sharing"

const channels = [
  {
    label: "Email",
    value: site.email,
    href: "mailto:" + site.email,
    note: "Best channel for engineering roles, collaborations, speaking, or technical questions.",
  },
  {
    label: "LinkedIn",
    value: "linkedin.com/in/jonathan-gobiel",
    href: "https://www.linkedin.com/in/jonathan-gobiel",
    note: "Work history, recommendations, and direct messages.",
  },
  {
    label: "GitHub",
    value: "github.com/gobielJonathan",
    href: "https://github.com/gobielJonathan",
    note: "Open-source repositories, experiments, and personal web projects.",
  },
  {
    label: "X / Twitter",
    value: "@gobiel__",
    href: "https://x.com/gobiel__",
    note: "Notes on frontend engineering, web performance, and AI agent workflows.",
  },
  {
    label: "Resume",
    value: "Google Drive PDF",
    href: RESUME_URL,
    note: "Up-to-date CV covering DANA Indonesia, Tokopedia / ByteDance, and BINUS.",
  },
] as const

export default function ContactPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    url: siteUrl + "/contact",
    name: "Contact " + site.name,
    mainEntity: { "@id": personId },
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-5 pt-28 pb-24 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />
      <Link
        href="/"
        className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to portfolio
      </Link>

      <header className="mt-8">
        <span className="section-kicker">Contact</span>
        <h1 className="font-display mt-3 text-4xl font-semibold tracking-[-0.05em] text-foreground sm:text-6xl">
          Say hello.
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
          I&apos;m based in Jakarta, Indonesia (UTC+7). Reach out anytime if you want to discuss frontend architecture,
          Core Web Vitals and web performance, multi-agent AI engineering loops, or senior frontend and product
          engineering roles.
        </p>
      </header>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {channels.map((ch) => (
          <a
            key={ch.label}
            href={ch.href}
            target={ch.href.startsWith("mailto:") ? undefined : "_blank"}
            rel="noopener noreferrer"
            className="panel group flex flex-col justify-between p-5 transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{ch.label}</span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
            </div>
            <p className="mt-2 font-display text-lg font-semibold text-foreground">{ch.value}</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{ch.note}</p>
          </a>
        ))}
      </div>

      <div className="mt-10">
        <a
          href={"mailto:" + site.email}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          <Mail className="h-4 w-4" />
          Email {site.email}
        </a>
      </div>
    </div>
  )
}
