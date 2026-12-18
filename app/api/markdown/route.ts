import type { NextRequest } from "next/server"
import { getAllBlogPosts } from "@/lib/blogs"
import { renderPageMarkdown } from "@/lib/agent-content"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const path =
    request.headers.get("x-markdown-path") ||
    request.nextUrl.searchParams.get("path") ||
    "/"
  const posts = await getAllBlogPosts()
  const { status, markdown } = renderPageMarkdown(path, posts)

  return new Response(markdown, {
    status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      Link: '</llms.txt>; rel="describedby"; type="text/markdown", </sitemap.xml>; rel="sitemap"; type="application/xml"',
      "Cache-Control": status === 200 ? "public, s-maxage=600, stale-while-revalidate=3600" : "no-store",
    },
  })
}
