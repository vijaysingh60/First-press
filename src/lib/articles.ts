import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, articleTags, tags, type Article } from "@/db/schema";

const published = eq(articles.status, "published");

export async function latestPublished(limit = 20, offset = 0) {
  return db
    .select()
    .from(articles)
    .where(published)
    .orderBy(desc(articles.publishedAt))
    .limit(limit)
    .offset(offset);
}

export async function publishedInCategory(category: string, limit = 20, offset = 0) {
  return db
    .select()
    .from(articles)
    .where(and(published, eq(articles.category, category)))
    .orderBy(desc(articles.publishedAt))
    .limit(limit)
    .offset(offset);
}

export async function countPublishedInCategory(category: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)` })
    .from(articles)
    .where(and(published, eq(articles.category, category)));
  return row?.n ?? 0;
}

export async function articleBySlug(slug: string) {
  return db.query.articles.findFirst({ where: eq(articles.slug, slug) });
}

export async function tagsForArticle(articleId: number) {
  return db
    .select({ slug: tags.slug, name: tags.name, kind: tags.kind })
    .from(articleTags)
    .innerJoin(tags, eq(tags.id, articleTags.tagId))
    .where(eq(articleTags.articleId, articleId));
}

/** Related = published stories sharing the most tags, then same category. */
export async function relatedArticles(article: Article, limit = 4) {
  const tagIds = (
    await db
      .select({ id: articleTags.tagId })
      .from(articleTags)
      .where(eq(articleTags.articleId, article.id))
  ).map((t) => t.id);

  let related: Article[] = [];
  if (tagIds.length) {
    const rows = await db
      .select({ a: articles, shared: sql<number>`count(*)` })
      .from(articleTags)
      .innerJoin(articles, eq(articles.id, articleTags.articleId))
      .where(and(inArray(articleTags.tagId, tagIds), published, ne(articles.id, article.id)))
      .groupBy(articles.id)
      .orderBy(desc(sql`count(*)`), desc(articles.publishedAt))
      .limit(limit);
    related = rows.map((r) => r.a);
  }
  if (related.length < limit) {
    const exclude = [article.id, ...related.map((r) => r.id)];
    const more = await db
      .select()
      .from(articles)
      .where(
        and(published, eq(articles.category, article.category), sql`${articles.id} not in ${exclude}`),
      )
      .orderBy(desc(articles.publishedAt))
      .limit(limit - related.length);
    related = [...related, ...more];
  }
  return related;
}

export async function tagWithArticles(slug: string) {
  const tag = await db.query.tags.findFirst({ where: eq(tags.slug, slug) });
  if (!tag) return null;
  const rows = await db
    .select({ a: articles })
    .from(articleTags)
    .innerJoin(articles, eq(articles.id, articleTags.articleId))
    .where(and(eq(articleTags.tagId, tag.id), published))
    .orderBy(desc(articles.publishedAt))
    .limit(50);
  return { tag, articles: rows.map((r) => r.a) };
}

/**
 * "Trending" for the MVP = highest-relevance stories published in the last
 * 48 hours. Swap for real pageview counts once analytics is wired up.
 */
export async function trending(limit = 5) {
  const since = new Date(Date.now() - 48 * 3600_000);
  return db
    .select()
    .from(articles)
    .where(and(published, sql`${articles.publishedAt} >= ${Math.floor(since.getTime() / 1000)}`))
    .orderBy(desc(articles.score), desc(articles.publishedAt))
    .limit(limit);
}
