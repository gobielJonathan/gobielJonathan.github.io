import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, ArrowUpRight, Gamepad2 } from "lucide-react"
import { site, siteUrl, jsonLd, personId } from "@/lib/site"

export const metadata: Metadata = {
  title: "About",
  description:
    "Background, career timeline, and engineering focus of Jonathan Gobiel — Product Engineer at DANA Indonesia, formerly Tokopedia (ByteDance / TikTok Shop) and BINUS R&D.",
  alternates: { canonical: "/about" },
}

export default function AboutPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: siteUrl + "/about",
    name: "About " + site.name,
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
        <span className="section-kicker">About</span>
        <h1 className="font-display mt-3 text-4xl font-semibold tracking-[-0.05em] text-foreground sm:text-6xl">
          Jonathan Gobiel
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
          Frontend-focused Software Engineer and Product Engineer based in Jakarta, Indonesia, with 8 years of
          professional experience building production web platforms for fintech, e-commerce, education, and enterprise
          products.
        </p>
      </header>

      <section className="mt-12 space-y-6 text-base leading-8 text-muted-foreground">
        <div className="panel p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.03em] text-foreground">What I work on</h2>
          <p className="mt-3">
            Since July 2026 I have been a Product Engineer at DANA Indonesia, where I design and operate a multi-agent
            AI team for a consumer fintech mobile web product. The team uses specialized agents for frontend
            development, pull request review, DevOps, QA, and technical documentation inside closed feedback loops
            (&ldquo;AI loop engineering&rdquo;), with engineers approving key decisions.
          </p>
          <p className="mt-4">
            Before moving into the Product Engineer role, I worked on DANA&apos;s Web Platform team (Oct 2025 – Jul
            2026), cutting a page bundle by 18%, reducing a heavy animation bundle by 79% through lazy loading,
            improving Core Web Vitals (LCP and TBT), and building internal CLI tools for route ownership and feature
            scaffolding.
          </p>
          <p className="mt-4">
            Prior to DANA, I spent four years as a Web Platform Software Engineer at Tokopedia (ByteDance / TikTok Shop,
            Sep 2021 – Oct 2025), helping lead the Tokopedia web platform migration into the TikTok ecosystem, cutting
            development build times by roughly 90%, standardizing i18n, and adding automated PR bundle-size checks. My
            career began at Bina Nusantara University (BINUS), where I graduated in Computer Science in 2021 (GPA 3.65)
            after working as a Teaching Assistant (2018–2019) and on the Research &amp; Development team (2019–2021).
          </p>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/play"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#2b2d42] bg-[#ffc93c] px-5 py-2 text-sm font-bold text-[#2b2d42] shadow-[0_3px_0_#2b2d42] transition-colors hover:bg-[#ff6b5b]"
          >
            <Gamepad2 className="h-4 w-4" />
            Explore Gobiel Island (3D)
          </Link>
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-card/80 px-5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/50"
          >
            Contact me
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link
            href="/blog"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-card/80 px-5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/50"
          >
            Read the blog
          </Link>
        </div>
      </section>
    </div>
  )
}
