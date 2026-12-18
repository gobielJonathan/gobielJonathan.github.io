import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { site, siteUrl } from "@/lib/site"

export const metadata: Metadata = {
  title: "Privacy",
  description: "Privacy policy for gobiel.online — analytics, local browser storage, and email contact handling.",
  alternates: { canonical: "/privacy" },
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 pt-28 pb-24 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to portfolio
      </Link>

      <header className="mt-8">
        <span className="section-kicker">Privacy</span>
        <h1 className="font-display mt-3 text-4xl font-semibold tracking-[-0.05em] text-foreground sm:text-6xl">
          Privacy Notice
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
          {siteUrl} is the personal portfolio and technical blog of {site.name}. It is designed to be lightweight,
          transparent, and respectful of your privacy.
        </p>
      </header>

      <div className="panel mt-10 space-y-6 p-6 text-base leading-8 text-muted-foreground sm:p-8">
        <section>
          <h2 className="font-display text-xl font-semibold text-foreground">No accounts, ads, or data sales</h2>
          <p className="mt-2">
            This website does not require user accounts or logins, does not serve third-party advertisements, and does
            not sell or rent visitor information to third parties.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-foreground">Aggregate analytics</h2>
          <p className="mt-2">
            This site uses Vercel Analytics to understand aggregate traffic patterns (such as which blog posts or pages
            are visited) and monitor site performance. No personal advertising profiles are created.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-foreground">Local browser storage (Gobiel Island)</h2>
          <p className="mt-2">
            If you play the optional 3D portfolio game at <Link href="/play" className="underline text-foreground">/play</Link>,
            your browser stores quest progress (visited landmarks, collected skill gems, and whether you found the
            rubber duck) under <code className="font-mono text-sm text-foreground">gobiel-island:v1</code> and your
            music mute preference under <code className="font-mono text-sm text-foreground">gobiel-island:music</code>{" "}
            in localStorage. This stays strictly on your own device and can be cleared anytime via the in-game Reset
            button or your browser settings.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-foreground">Email inquiries</h2>
          <p className="mt-2">
            If you send an email to{" "}
            <a href={"mailto:" + site.email} className="underline text-foreground">
              {site.email}
            </a>
            , your message and address are used only to respond to your inquiry.
          </p>
        </section>
      </div>
    </div>
  )
}
