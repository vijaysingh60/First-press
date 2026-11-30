import { and, desc, eq, gte, inArray, isNull, notInArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { articles, type Article } from "@/db/schema";
import { getAutopilot } from "./settings";
import { queueSocialPosts } from "./social-queue";
import { slugify } from "./text";

/** Drafts made without Claude (source excerpts) or by the seed script never go live on their own. */
const NOT_AI = ["fallback", "none", "seed"];

/** The fields that change when a story goes live. Gives it a clean, permanent URL the first time. */
export function publishFields(existing: Article, headline: string, by: "editor" | "autopilot") {
  const first = !existing.publishedAt;
  return {
    status: "published" as const,
    slug: first ? `${slugify(headline, 70)}-${existing.id}` : existing.slug,
    publishedAt: existing.publishedAt ?? new Date(),
    publishedBy: existing.publishedBy ?? by,
    // Reviewed (or passed autopilot's bar): an old AI error no longer applies.
    draftError: null,
    updatedAt: new Date(),
  };
}

/** Refresh cached pages after a publish. Outside a Next request (CLI scripts) there is nothing to refresh. */
export function refreshSite() {
  try {
    revalidatePath("/", "layout");
  } catch {
    /* not inside a Next.js request */
  }
}

/** Publish a story and, the first time it goes live, queue it for the connected socials. */
export async function publishArticle(id: number, by: "editor" | "autopilot") {
  const existing = await db.query.articles.findFirst({ where: eq(articles.id, id) });
  if (!existing) throw new Error(`Article ${id} not found`);
  const first = !existing.publishedAt;
  await db.update(articles).set(publishFields(existing, existing.headline, by)).where(eq(articles.id, id));
  const queued = first ? await queueSocialPosts(id) : [];
  refreshSite();
  return { id, first, queued };
}

/**
 * Autopilot: publish strong AI drafts without waiting for an editor, within the limits set on
 * /admin/settings. Anything below the bar stays in the queue for a human.
 */
export async function runAutopilot() {
  const s = await getAutopilot();
  if (!s.autoPublish || s.storyTypes.length === 0) return { enabled: s.autoPublish, published: [] as number[] };

  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000);
  const recent = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(eq(articles.publishedBy, "autopilot"), gte(articles.publishedAt, dayAgo)));
  const room = Math.max(0, s.maxPerDay - recent.length);
  if (room === 0) return { enabled: true, published: [] as number[], capped: true };

  const candidates = await db
    .select({ id: articles.id })
    .from(articles)
    .where(
      and(
        eq(articles.status, "draft"),
        isNull(articles.draftError),
        notInArray(articles.draftedBy, NOT_AI),
        gte(articles.score, s.minScore),
        inArray(articles.storyType, s.storyTypes),
        // Stale stories are not news any more; leave them to an editor.
        gte(articles.createdAt, dayAgo),
      ),
    )
    .orderBy(desc(articles.score), desc(articles.createdAt))
    .limit(room);

  const published: number[] = [];
  for (const c of candidates) {
    await publishArticle(c.id, "autopilot");
    published.push(c.id);
  }
  return { enabled: true, published };
}
