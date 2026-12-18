import { getAllBlogPosts } from "@/lib/blogs"
import { renderLlmsTxt } from "@/lib/agent-content"

export const dynamic = "force-static"

export async function GET() {
  const posts = await getAllBlogPosts()
  return new Response(renderLlmsTxt(posts), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
