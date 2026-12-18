import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site"

const AI_CRAWLERS = [
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-Web",
  "PerplexityBot",
  "Google-Extended",
  "Applebot-Extended",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/blog-assets/", "/api/"],
      },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: ["/blog-assets/", "/api/"],
      })),
    ],
    sitemap: siteUrl + "/sitemap.xml",
    host: siteUrl,
  }
}
