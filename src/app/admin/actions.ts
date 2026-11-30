"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { articles, SOCIAL_NETWORKS, tags, type CardData, type SocialNetwork } from "@/db/schema";
import { logIn, logOut, requireAdmin } from "@/lib/auth";
import { draftArticle, draftPending } from "@/lib/draft";
import { ingestAll } from "@/lib/ingest";
import { setArticleTags } from "@/lib/tags";
import { CATEGORY_SLUGS } from "@/lib/site";
import { publishFields, runAutopilot } from "@/lib/publish";
import { cancelPosts, postNow, processSocialQueue, queueSocialPosts } from "@/lib/social-queue";
import { getAutopilot, saveAutopilot, STORY_TYPES } from "@/lib/settings";

export async function loginAction(_prev: string | null, form: FormData) {
  const ok = await logIn(String(form.get("password") ?? ""));
  if (!ok) return "Wrong password.";
  redirect("/admin");
}

export async function logoutAction() {
  await logOut();
  redirect("/admin/login");
}

export async function runPipelineAction() {
  await requireAdmin();
  const ingest = await ingestAll();
  const drafts = await draftPending(5);
  const auto = await runAutopilot();
  revalidatePath("/admin");
  const fallback = drafts.filter((d) => d.draftedBy === "fallback").length;
  redirect(
    `/admin?msg=${encodeURIComponent(
      `Picked up ${ingest.inserted} new items (${ingest.newArticles} new stories). Drafted ${drafts.length}${fallback ? `, ${fallback} without AI` : ""}.${auto.published.length ? ` Autopilot published ${auto.published.length}.` : ""}`,
    )}`,
  );
}

export async function draftPendingAction() {
  await requireAdmin();
  const drafts = await draftPending(10);
  revalidatePath("/admin");
  redirect(`/admin?status=draft&msg=${encodeURIComponent(`Drafted ${drafts.length} stories.`)}`);
}

export async function redraftAction(id: number) {
  await requireAdmin();
  const r = await draftArticle(id);
  revalidatePath(`/admin/${id}`);
  redirect(
    `/admin/${id}?msg=${encodeURIComponent(
      r.draftedBy === "fallback" ? `AI draft failed: ${r.draftError}` : "Re-drafted with AI.",
    )}`,
  );
}

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const nullable = (form: FormData, key: string) => str(form, key) || null;

export async function saveArticleAction(id: number, form: FormData) {
  await requireAdmin();
  const intent = str(form, "intent"); // save | publish | unpublish | reject
  const existing = await db.query.articles.findFirst({ where: eq(articles.id, id) });
  if (!existing) throw new Error("Not found");

  const category = str(form, "category");
  const card: CardData = {
    kicker: nullable(form, "card.kicker"),
    bigNumber: nullable(form, "card.bigNumber"),
    company: nullable(form, "card.company"),
    round: nullable(form, "card.round"),
    investors: nullable(form, "card.investors"),
    person: nullable(form, "card.person"),
    role: nullable(form, "card.role"),
    quote: nullable(form, "card.quote"),
    quoteBy: nullable(form, "card.quoteBy"),
  };

  const headline = str(form, "headline") || existing.headline;
  const status =
    intent === "publish"
      ? "published"
      : intent === "unpublish"
        ? "draft"
        : intent === "reject"
          ? "rejected"
          : existing.status === "pending"
            ? "draft"
            : existing.status;
  const firstPublish = status === "published" && !existing.publishedAt;

  await db
    .update(articles)
    .set({
      headline,
      dek: str(form, "dek"),
      body: str(form, "body"),
      whyItMatters: str(form, "whyItMatters"),
      category: (CATEGORY_SLUGS as readonly string[]).includes(category) ? category : existing.category,
      storyType: str(form, "storyType") as typeof existing.storyType,
      author: str(form, "author") || "FirstPress Desk",
      card,
      captions: {
        linkedin: str(form, "captions.linkedin"),
        x: str(form, "captions.x"),
        instagram: str(form, "captions.instagram"),
      },
      status,
      updatedAt: new Date(),
      ...(status === "published" ? publishFields(existing, headline, "editor") : {}),
    })
    .where(eq(articles.id, id));

  let socialNote = "";
  if (firstPublish && form.get("postToSocials")) {
    const queued = await queueSocialPosts(id);
    socialNote = queued.length ? ` Queued for ${queued.join(", ")}.` : " No social accounts connected.";
  }
  if (status === "draft" || status === "rejected") await cancelPosts({ articleId: id });

  // Tags: comma-separated names; keep the kind of tags that already exist.
  const names = str(form, "tags").split(",").map((t) => t.trim()).filter(Boolean);
  const known = await db.select().from(tags);
  await setArticleTags(
    id,
    names.map((name) => ({
      name,
      kind: known.find((k) => k.name.toLowerCase() === name.toLowerCase())?.kind ?? "topic",
    })),
  );

  revalidatePath("/", "layout");
  const msg =
    ({ publish: firstPublish ? "Published." : "Updated.", unpublish: "Unpublished. Queued social posts cancelled.", reject: "Rejected." }[intent] ??
      "Saved.") + socialNote;
  if (intent === "reject") redirect(`/admin?msg=${encodeURIComponent(msg)}`);
  redirect(`/admin/${id}?msg=${encodeURIComponent(msg)}`);
}

const isNetwork = (v: string): v is SocialNetwork => (SOCIAL_NETWORKS as readonly string[]).includes(v);

/** "Post now" / "Retry" on the edit page: skip the schedule for one network. */
export async function postNowAction(articleId: number, form: FormData) {
  await requireAdmin();
  const network = str(form, "network");
  if (!isNetwork(network)) throw new Error("Unknown network");
  const r = await postNow(articleId, network);
  revalidatePath(`/admin/${articleId}`);
  const msg =
    r?.status === "posted"
      ? `Posted to ${network}${r.dryRun ? " (dry run)" : ""}.`
      : `${network}: ${r?.error ?? r?.status ?? "not posted"}`;
  redirect(`/admin/${articleId}?msg=${encodeURIComponent(msg)}`);
}

export async function cancelPostAction(postId: number, back: string) {
  await requireAdmin();
  await cancelPosts({ id: postId });
  revalidatePath(back);
  redirect(back);
}

export async function processQueueAction() {
  await requireAdmin();
  const done = await processSocialQueue(20);
  const posted = done.filter((d) => d.status === "posted").length;
  revalidatePath("/admin/social");
  redirect(`/admin/social?msg=${encodeURIComponent(`Ran ${done.length} due posts: ${posted} posted.`)}`);
}

export async function saveSettingsAction(form: FormData) {
  await requireAdmin();
  const current = await getAutopilot();
  const num = (k: string, min: number, max: number, fallback: number) => {
    const n = Number(form.get(k));
    return Number.isFinite(n) && form.get(k) !== "" ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
  };
  await saveAutopilot({
    autoPublish: form.get("autoPublish") === "on",
    minScore: num("minScore", 0, 100, current.minScore),
    storyTypes: STORY_TYPES.filter((t) => form.get(`type.${t}`) === "on"),
    maxPerDay: num("maxPerDay", 0, 500, current.maxPerDay),
    autoPost: Object.fromEntries(SOCIAL_NETWORKS.map((n) => [n, form.get(`post.${n}`) === "on"])) as Record<
      SocialNetwork,
      boolean
    >,
    gapMinutes: num("gapMinutes", 0, 24 * 60, current.gapMinutes),
    quietStart: num("quietStart", 0, 23, current.quietStart),
    quietEnd: num("quietEnd", 0, 23, current.quietEnd),
  });
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?msg=${encodeURIComponent("Settings saved.")}`);
}
