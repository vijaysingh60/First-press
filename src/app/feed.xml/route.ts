import { latestPublished } from "@/lib/articles";
import { articleUrl } from "@/lib/social";
import { categoryName, SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const items = await latestPublished(50);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(SITE.name)}</title>
<link>${SITE.url}</link>
<description>${esc(SITE.description)}</description>
<language>en-in</language>
<atom:link href="${SITE.url}/feed.xml" rel="self" type="application/rss+xml"/>
${items
  .map(
    (a) => `<item>
<title>${esc(a.headline)}</title>
<link>${articleUrl(a)}</link>
<guid isPermaLink="true">${articleUrl(a)}</guid>
<pubDate>${a.publishedAt?.toUTCString() ?? ""}</pubDate>
<category>${esc(categoryName(a.category))}</category>
<description>${esc(a.dek)}</description>
</item>`,
  )
  .join("\n")}
</channel>
</rss>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "s-maxage=300" },
  });
}
