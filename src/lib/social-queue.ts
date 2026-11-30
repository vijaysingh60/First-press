import { and, desc, eq, inArray, lt, lte } from "drizzle-orm";
import { db } from "@/db";
import { articles, SOCIAL_NETWORKS, socialPosts, type SocialNetwork, type SocialPost } from "@/db/schema";
import { getAutopilot, type AutopilotSettings } from "./settings";
import { articleUrl } from "./social";
import { renderCard } from "./render-card";
import { NETWORKS, isConnected, isDryRun } from "./social-networks";
import { NetworkError } from "./social-networks/types";

const MAX_ATTEMPTS = 3;
const MINUTE = 60_000;

function istHour(d: Date) {
  return Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(d),
  );
}

function inQuietHours(d: Date, s: AutopilotSettings) {
  if (s.quietStart === s.quietEnd) return false;
  const h = istHour(d);
  return s.quietStart < s.quietEnd ? h >= s.quietStart && h < s.quietEnd : h >= s.quietStart || h < s.quietEnd;
}

/** The next free posting slot on a network: after the last post plus the gap, outside quiet hours. */
async function nextSlot(network: SocialNetwork, s: AutopilotSettings) {
  const [lastQueued] = await db
    .select({ at: socialPosts.scheduledFor })
    .from(socialPosts)
    .where(and(eq(socialPosts.network, network), inArray(socialPosts.status, ["queued", "posting"])))
    .orderBy(desc(socialPosts.scheduledFor))
    .limit(1);
  const [lastPosted] = await db
    .select({ at: socialPosts.postedAt })
    .from(socialPosts)
    .where(and(eq(socialPosts.network, network), eq(socialPosts.status, "posted")))
    .orderBy(desc(socialPosts.postedAt))
    .limit(1);
  const last = Math.max(lastQueued?.at?.getTime() ?? 0, lastPosted?.at?.getTime() ?? 0);
  let slot = new Date(Math.max(Date.now(), last ? last + s.gapMinutes * MINUTE : 0));
  for (let i = 0; i < 200 && inQuietHours(slot, s); i++) slot = new Date(slot.getTime() + 15 * MINUTE);
  return slot;
}

/**
 * Queue a newly published story for its social posts. By default: every network that is switched on
 * in autopilot settings and connected. Returns the networks that were queued.
 */
export async function queueSocialPosts(articleId: number, only?: SocialNetwork[]) {
  const s = await getAutopilot();
  const targets = (only ?? SOCIAL_NETWORKS.filter((n) => s.autoPost[n])).filter(isConnected);
  const queued: SocialNetwork[] = [];
  for (const network of targets) {
    const rows = await db
      .insert(socialPosts)
      .values({ articleId, network, scheduledFor: await nextSlot(network, s), dryRun: isDryRun() })
      .onConflictDoNothing()
      .returning({ id: socialPosts.id });
    if (rows.length) queued.push(network);
  }
  return queued;
}

/** Post one queued row now. Safe to call twice: only the caller that claims the row posts it. */
async function runPost(id: number): Promise<SocialPost | undefined> {
  const [row] = await db
    .update(socialPosts)
    .set({ status: "posting", updatedAt: new Date() })
    .where(and(eq(socialPosts.id, id), eq(socialPosts.status, "queued")))
    .returning();
  if (!row) return db.query.socialPosts.findFirst({ where: eq(socialPosts.id, id) });

  const attempts = row.attempts + 1;
  const finish = async (set: Partial<SocialPost>) => {
    const [done] = await db
      .update(socialPosts)
      .set({ attempts, updatedAt: new Date(), ...set })
      .where(eq(socialPosts.id, id))
      .returning();
    return done;
  };

  const article = await db.query.articles.findFirst({ where: eq(articles.id, row.articleId) });
  if (!article || article.status !== "published") {
    return finish({ status: "cancelled", error: "Story is not published any more." });
  }

  const network = NETWORKS[row.network];
  try {
    let result;
    if (row.dryRun || isDryRun()) {
      // Render the real image so a dry run still proves the card works, then stop short of posting.
      await renderCard(article, network.format, network.imageType);
      result = { id: `dry-run-${row.id}`, url: null };
    } else {
      if (!isConnected(row.network)) throw new NetworkError(`${network.label} is not connected.`, false);
      result = await network.post({ article, articleUrl: articleUrl(article) });
    }
    return finish({
      status: "posted",
      externalId: result.id,
      url: result.url ?? null,
      error: null,
      postedAt: new Date(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const retryable = !(err instanceof NetworkError) || err.retryable;
    if (retryable && attempts < MAX_ATTEMPTS) {
      return finish({
        status: "queued",
        error: `Attempt ${attempts} failed, retrying: ${message}`,
        scheduledFor: new Date(Date.now() + 15 * attempts * MINUTE),
      });
    }
    return finish({ status: "failed", error: message });
  }
}

/** Post everything that is due. Called by the cron job every 15 minutes. */
export async function processSocialQueue(limit = 8) {
  // A post stuck in "posting" for 10+ minutes means a run crashed mid-way; put it back.
  await db
    .update(socialPosts)
    .set({ status: "queued", updatedAt: new Date() })
    .where(and(eq(socialPosts.status, "posting"), lt(socialPosts.updatedAt, new Date(Date.now() - 10 * MINUTE))));

  const due = await db
    .select({ id: socialPosts.id })
    .from(socialPosts)
    .where(and(eq(socialPosts.status, "queued"), lte(socialPosts.scheduledFor, new Date())))
    .orderBy(socialPosts.scheduledFor)
    .limit(limit);

  const results: SocialPost[] = [];
  for (const d of due) {
    const r = await runPost(d.id);
    if (r) results.push(r);
  }
  return results;
}

/** Editor's "Post now" / "Retry": skip the schedule and post this story to one network immediately. */
export async function postNow(articleId: number, network: SocialNetwork) {
  const existing = await db.query.socialPosts.findFirst({
    where: and(eq(socialPosts.articleId, articleId), eq(socialPosts.network, network)),
  });
  if (existing?.status === "posted") return existing;
  if (existing?.status === "posting") return existing;
  let id = existing?.id;
  if (existing) {
    await db
      .update(socialPosts)
      .set({ status: "queued", scheduledFor: new Date(), attempts: 0, error: null, dryRun: isDryRun() })
      .where(eq(socialPosts.id, existing.id));
  } else {
    const [row] = await db
      .insert(socialPosts)
      .values({ articleId, network, scheduledFor: new Date(), dryRun: isDryRun() })
      .returning({ id: socialPosts.id });
    id = row.id;
  }
  return runPost(id!);
}

/** Stop queued posts for a story (it was unpublished or rejected), or a single post by id. */
export async function cancelPosts(where: { articleId: number } | { id: number }) {
  await db
    .update(socialPosts)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(
      and(
        "articleId" in where ? eq(socialPosts.articleId, where.articleId) : eq(socialPosts.id, where.id),
        inArray(socialPosts.status, ["queued", "failed"]),
      ),
    );
}

export async function postsForArticle(articleId: number) {
  return db.select().from(socialPosts).where(eq(socialPosts.articleId, articleId));
}
