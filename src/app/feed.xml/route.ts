import { rssResponse } from "@/lib/feed";
import { getEditoriales } from "@/lib/posts";
import { feeds, siteConfig } from "@/config/site";

export const dynamic = "force-static";
export const revalidate = 3600;

/**
 * The main feed: what I write. (The daily news, and its own feed at
 * /noticias/feed.xml, left this blog on 27-nov-2026.)
 */
export function GET() {
  return rssResponse({
    posts: getEditoriales(),
    title: feeds.editorial.title,
    description: siteConfig.description,
    feedPath: feeds.editorial.href,
  });
}
