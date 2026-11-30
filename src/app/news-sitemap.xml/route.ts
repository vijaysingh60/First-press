import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { articleUrl } from "@/lib/social";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Google News sitemap: only stories from the last 48 hours. */
export async function GET() {
  const since = new Date(Date.now() - 48 * 3600_000);
  const rows = await db
    .select()
    .from(articles)
    .where(and(eq(articles.status, "published"), gte(articles.publishedAt, since)))
    .orderBy(desc(articles.publishedAt))
    .limit(1000);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${rows
  .map(
    (a) => `<url><loc>${articleUrl(a)}</loc><news:news><news:publication><news:name>${SITE.name}</news:name><news:language>en</news:language></news:publication><news:publication_date>${a.publishedAt?.toISOString()}</news:publication_date><news:title>${esc(a.headline)}</news:title></news:news></url>`,
  )
  .join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
