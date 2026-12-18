import { NextResponse, type NextRequest } from "next/server"

const SKIP_EXT = /\.(?:png|jpe?g|webp|avif|gif|svg|ico|css|js|mjs|map|woff2?|ttf|json|xml|txt|webmanifest)$/i

function wantsMarkdown(accept: string | null): boolean {
  if (!accept) return false
  const lower = accept.toLowerCase()
  if (!lower.includes("text/markdown")) return false
  // If a browser explicitly asks for text/html without prioritizing text/markdown, serve HTML.
  if (!lower.includes("text/html")) return true
  const mdIdx = lower.indexOf("text/markdown")
  const htmlIdx = lower.indexOf("text/html")
  return mdIdx < htmlIdx
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/blog-assets/") ||
    pathname === "/llms.txt" ||
    pathname === "/llms-full.txt" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    SKIP_EXT.test(pathname)
  ) {
    return NextResponse.next()
  }

  if (wantsMarkdown(request.headers.get("accept"))) {
    const url = request.nextUrl.clone()
    url.pathname = "/api/markdown"
    url.searchParams.set("path", pathname)
    const reqHeaders = new Headers(request.headers)
    reqHeaders.set("x-markdown-path", pathname)
    return NextResponse.rewrite(url, { request: { headers: reqHeaders } })
  }

  const response = NextResponse.next()
  response.headers.append("Vary", "Accept")
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
