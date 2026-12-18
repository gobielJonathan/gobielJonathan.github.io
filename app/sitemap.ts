import type { MetadataRoute } from "next"
import { getAllBlogPosts } from "@/lib/blogs"
import { siteUrl } from "@/lib/site"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllBlogPosts()
  const latestPost = posts.reduce<Date | undefined>((latest, post) => {
    if (!post.publishedAt) return latest
    const d = new Date(post.publishedAt)
    return !latest || d > latest ? d : latest
  }, undefined)

  const pages: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: latestPost ?? new Date(),
      changeFrequency: "monthly",
      priority: 1,
      images: [siteUrl + "/me.jpg", siteUrl + "/island-preview.webp"],
    },
    {
      url: siteUrl + "/play",
      lastModified: latestPost ?? new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
      images: [siteUrl + "/island-preview.webp"],
    },
    {
      url: siteUrl + "/blog",
      lastModified: latestPost ?? new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: siteUrl + "/about",
      lastModified: latestPost ?? new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: siteUrl + "/contact",
      lastModified: latestPost ?? new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: siteUrl + "/privacy",
      lastModified: latestPost ?? new Date(),
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: siteUrl + "/llms.txt",
      lastModified: latestPost ?? new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: siteUrl + "/llms-full.txt",
      lastModified: latestPost ?? new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ]

  const blogPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: siteUrl + "/blog/" + post.slug,
    ...(post.publishedAt ? { lastModified: new Date(post.publishedAt) } : {}),
    changeFrequency: "monthly",
    priority: 0.75,
  }))

  return [...pages, ...blogPages]
}
