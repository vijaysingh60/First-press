import Parser from "rss-parser";
import { and, desc, eq, gte, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { articles, feedItems } from "@/db/schema";
import { SOURCES, type Source } from "./sources";
import { jaccard, slugify, stripHtml, titleTokens } from "./text";

const parser = new Parser({
  timeout: 12_000,
  headers: { "User-Agent": "FirstPressBot/0.1 (+news aggregator)" },
});

/** Two headlines with this much token overlap are treated as the same event. */
const SAME_STORY_THRESHOLD = 0.45;
/** Only cluster against articles created in this window. */
const CLUSTER_WINDOW_HOURS = 72;
/** Ignore feed items older than this. */
const MAX_ITEM_AGE_HOURS = 48;

export type IngestResult = {
  fetched: number;
  inserted: number;
  newArticles: number;
  mergedIntoExisting: number;
  errors: { source: string; error: string }[];
};

async function fetchSource(source: Source) {
  const feed = await parser.parseURL(source.url);
  const cutoff = Date.now() - MAX_ITEM_AGE_HOURS * 3600_000;
  return (feed.items ?? [])
    .map((item) => {
      const published = item.isoDate ? new Date(item.isoDate) : null;
      const content = stripHtml(
        (item["content:encoded"] as string | undefined) ?? item.content ?? "",
      );
      return {
        sourceId: source.id,
        // Google News items carry the real publisher in <source>
        sourceName:
          (item as { source?: string }).source && source.id.startsWith("gnews")
            ? String((item as { source?: string }).source)
            : source.name,
        url: item.link ?? "",
        title: stripHtml(item.title ?? ""),
        summary: stripHtml(item.contentSnippet ?? item.summary ?? "").slice(0, 1200),
        content: content.slice(0, 6000),
        publishedAt: published,
      };
    })
    .filter(
      (i) =>
        i.url &&
        i.title &&
        (!i.publishedAt || i.publishedAt.getTime() >= cutoff),
    );
}

/**
 * Pull every source, store new items, and group them into articles.
 * New articles start as "pending" and wait for drafting.
 */
export async function ingestAll(sources: Source[] = SOURCES): Promise<IngestResult> {
  const result: IngestResult = {
    fetched: 0,
    inserted: 0,
    newArticles: 0,
    mergedIntoExisting: 0,
    errors: [],
  };

  const settled = await Promise.allSettled(sources.map(fetchSource));
  const rows = settled.flatMap((s, i) => {
    if (s.status === "fulfilled") return s.value;
    result.errors.push({ source: sources[i].id, error: String(s.reason?.message ?? s.reason) });
    return [];
  });
  result.fetched = rows.length;
  if (!rows.length) return result;

  // De-duplicate by URL within this batch, then insert (existing URLs ignored).
  const byUrl = new Map(rows.map((r) => [r.url, r]));
  const inserted = await db
    .insert(feedItems)
    .values([...byUrl.values()])
    .onConflictDoNothing({ target: feedItems.url })
    .returning();
  result.inserted = inserted.length;

  const clustered = await clusterItems(inserted.map((i) => i.id));
  result.newArticles = clustered.created;
  result.mergedIntoExisting = clustered.merged;
  return result;
}

/** Attach unclustered feed items to an existing recent article or create one. */
export async function clusterItems(itemIds: number[]) {
  let created = 0;
  let merged = 0;
  if (!itemIds.length) return { created, merged };

  const items = await db
    .select()
    .from(feedItems)
    .where(and(inArray(feedItems.id, itemIds), isNull(feedItems.articleId)))
    .orderBy(feedItems.publishedAt);

  const since = new Date(Date.now() - CLUSTER_WINDOW_HOURS * 3600_000);
  const recent = await db
    .select({ id: articles.id, clusterKey: articles.clusterKey })
    .from(articles)
    .where(gte(articles.createdAt, since))
    .orderBy(desc(articles.createdAt));
  const candidates = recent.map((a) => ({ id: a.id, tokens: a.clusterKey.split(" ") }));

  for (const item of items) {
    const tokens = titleTokens(item.title);
    let best: { id: number; score: number } | null = null;
    for (const c of candidates) {
      const score = jaccard(tokens, c.tokens);
      if (score >= SAME_STORY_THRESHOLD && (!best || score > best.score)) {
        best = { id: c.id, score };
      }
    }

    if (best) {
      await db.update(feedItems).set({ articleId: best.id }).where(eq(feedItems.id, item.id));
      merged++;
      continue;
    }

    const [article] = await db
      .insert(articles)
      .values({
        slug: `${slugify(item.title, 60)}-${Date.now().toString(36)}${item.id}`,
        status: "pending",
        clusterKey: tokens.join(" "),
        headline: item.title,
        dek: item.summary.slice(0, 280),
        sources: [{ name: item.sourceName, url: item.url }],
      })
      .returning({ id: articles.id });
    await db.update(feedItems).set({ articleId: article.id }).where(eq(feedItems.id, item.id));
    candidates.unshift({ id: article.id, tokens });
    created++;
  }
  return { created, merged };
}
