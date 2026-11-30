import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { articles, feedItems, SOCIAL_NETWORKS } from "@/db/schema";
import { tagsForArticle } from "@/lib/articles";
import { CATEGORIES } from "@/lib/site";
import { captionsWithLinks, SOCIAL_FORMATS, socialImageUrl, type SocialFormat } from "@/lib/social";
import { formatDate, timeAgo } from "@/lib/format";
import { SubmitButton } from "@/components/submit-button";
import { CopyButton } from "@/components/copy-button";
import { cancelPostAction, postNowAction, redraftAction, saveArticleAction } from "../../actions";
import { postsForArticle } from "@/lib/social-queue";
import { NETWORKS, isConnected, isDryRun } from "@/lib/social-networks";
import { getAutopilot } from "@/lib/settings";
import { PostStatus } from "@/components/post-status";

const STORY_TYPES = ["news", "funding", "people", "campaign", "opinion", "data"] as const;

const field = "w-full rounded-md border border-line bg-surface px-3 py-2 text-sm";
const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted";

export default async function EditArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const { id: rawId } = await params;
  const { msg } = await searchParams;
  const id = Number(rawId);
  const article = await db.query.articles.findFirst({ where: eq(articles.id, id) });
  if (!article) notFound();

  const [items, tagRows, posts, autopilot] = await Promise.all([
    db.select().from(feedItems).where(eq(feedItems.articleId, id)).orderBy(asc(feedItems.publishedAt)),
    tagsForArticle(id),
    postsForArticle(id),
    getAutopilot(),
  ]);
  const postNow = postNowAction.bind(null, id);
  const connected = SOCIAL_NETWORKS.filter(isConnected);
  const card = article.card ?? {};
  const captions = captionsWithLinks(article);
  const save = saveArticleAction.bind(null, id);
  const redraft = redraftAction.bind(null, id);
  const isPublished = article.status === "published";

  return (
    <div>
      <Link href={`/admin?status=${article.status}`} className="text-sm text-muted hover:underline">
        ← Back to queue
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className="rounded bg-surface px-2 py-0.5 font-semibold uppercase">{article.status}</span>
        <span>Relevance {article.score}</span>
        <span>· drafted by {article.draftedBy}</span>
        <span>· picked up {timeAgo(article.createdAt)}</span>
        {isPublished && (
          <span>
            · published {formatDate(article.publishedAt)}
            {article.publishedBy === "autopilot" && " by autopilot"}
          </span>
        )}
      </div>
      {msg && <p className="mt-3 rounded-md border border-line bg-surface px-3 py-2 text-sm">{msg}</p>}
      {article.draftError && (
        <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          AI draft unavailable: {article.draftError}
        </p>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <form action={save} className="flex flex-col gap-4">
          <div>
            <label className={label} htmlFor="headline">Headline</label>
            <input id="headline" name="headline" defaultValue={article.headline} className={`${field} text-lg font-semibold`} />
          </div>
          <div>
            <label className={label} htmlFor="dek">Standfirst</label>
            <textarea id="dek" name="dek" rows={2} defaultValue={article.dek} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="body">Body (Markdown)</label>
            <textarea id="body" name="body" rows={14} defaultValue={article.body} className={`${field} font-mono`} />
          </div>
          <div>
            <label className={label} htmlFor="whyItMatters">Why it matters</label>
            <textarea id="whyItMatters" name="whyItMatters" rows={3} defaultValue={article.whyItMatters} className={field} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={label} htmlFor="category">Section</label>
              <select id="category" name="category" defaultValue={article.category} className={field}>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="storyType">Story type (card template)</label>
              <select id="storyType" name="storyType" defaultValue={article.storyType} className={field}>
                {STORY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="author">Byline</label>
              <input id="author" name="author" defaultValue={article.author} className={field} />
            </div>
          </div>
          <div>
            <label className={label} htmlFor="tags">Tags (comma-separated)</label>
            <input id="tags" name="tags" defaultValue={tagRows.map((t) => t.name).join(", ")} className={field} />
          </div>

          <fieldset className="rounded-lg border border-line p-4">
            <legend className="px-1 text-sm font-semibold">Social card data</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["kicker", "Kicker"],
                  ["bigNumber", "Big number"],
                  ["company", "Company"],
                  ["round", "Round"],
                  ["investors", "Investors"],
                  ["person", "Person"],
                  ["role", "New role"],
                  ["quoteBy", "Quote by"],
                ] as const
              ).map(([k, l]) => (
                <div key={k}>
                  <label className={label} htmlFor={`card.${k}`}>{l}</label>
                  <input id={`card.${k}`} name={`card.${k}`} defaultValue={card[k] ?? ""} className={field} />
                </div>
              ))}
              <div className="sm:col-span-3">
                <label className={label} htmlFor="card.quote">Quote (must appear in a source)</label>
                <textarea id="card.quote" name="card.quote" rows={2} defaultValue={card.quote ?? ""} className={field} />
              </div>
            </div>
          </fieldset>

          <fieldset className="rounded-lg border border-line p-4">
            <legend className="px-1 text-sm font-semibold">Captions</legend>
            {(["linkedin", "x", "instagram"] as const).map((k) => (
              <div key={k} className="mb-3">
                <label className={label} htmlFor={`captions.${k}`}>{k === "x" ? "X" : k[0].toUpperCase() + k.slice(1)}</label>
                <textarea id={`captions.${k}`} name={`captions.${k}`} rows={k === "x" ? 2 : 4} defaultValue={article.captions?.[k] ?? ""} className={field} />
              </div>
            ))}
            <p className="text-xs text-muted">The article link is added automatically when you copy a caption.</p>
          </fieldset>

          <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-2 border-t border-line bg-paper px-1 py-3">
            <SubmitButton name="intent" value="save" variant="secondary" pendingText="Saving…">Save</SubmitButton>
            {isPublished ? (
              <>
                <SubmitButton name="intent" value="publish" pendingText="Updating…">Update live story</SubmitButton>
                <SubmitButton name="intent" value="unpublish" variant="secondary" pendingText="…">Unpublish</SubmitButton>
              </>
            ) : (
              <>
                <SubmitButton name="intent" value="publish" pendingText="Publishing…">Save &amp; publish</SubmitButton>
                <label className="flex items-center gap-1.5 text-sm" title="Posts go out one at a time, spaced by the gap set in Autopilot settings">
                  <input
                    type="checkbox"
                    name="postToSocials"
                    defaultChecked={connected.some((n) => autopilot.autoPost[n])}
                    disabled={connected.length === 0}
                  />
                  {connected.length ? "and post to socials" : "no socials connected"}
                </label>
              </>
            )}
            <SubmitButton name="intent" value="reject" variant="danger" pendingText="…">Reject</SubmitButton>
            {isPublished && (
              <Link href={`/news/${article.slug}`} target="_blank" className="self-center text-sm text-brand hover:underline">
                View live ↗
              </Link>
            )}
          </div>
        </form>

        <aside className="flex flex-col gap-6">
          <section>
            <h2 className="text-sm font-semibold">Sources ({items.length})</h2>
            <ul className="mt-2 space-y-2 text-sm">
              {items.map((it) => (
                <li key={it.id}>
                  <a href={it.url} target="_blank" rel="noreferrer" className="text-brand hover:underline">
                    {it.title}
                  </a>
                  <span className="block text-xs text-muted">
                    {it.sourceName} · {timeAgo(it.publishedAt ?? it.fetchedAt)}
                  </span>
                </li>
              ))}
            </ul>
            <form action={redraft} className="mt-3">
              <SubmitButton variant="secondary" pendingText="Re-drafting…">Re-draft with AI</SubmitButton>
            </form>
          </section>

          <section>
            <h2 className="text-sm font-semibold">
              Social posts {isDryRun() && <span className="font-normal text-amber-700">(dry run)</span>}
            </h2>
            {!isPublished && <p className="text-xs text-muted">Posts go out once the story is published.</p>}
            <ul className="mt-2 divide-y divide-line rounded-md border border-line text-sm">
              {SOCIAL_NETWORKS.map((n) => {
                const p = posts.find((x) => x.network === n);
                const canPost = isPublished && isConnected(n) && p?.status !== "posted" && p?.status !== "posting";
                return (
                  <li key={n} className="flex flex-wrap items-center gap-2 px-3 py-2">
                    <span className="w-24 font-medium">{NETWORKS[n].label}</span>
                    {p ? (
                      <PostStatus post={p} />
                    ) : (
                      <span className="text-xs text-muted">{isConnected(n) ? "not posted" : "not connected"}</span>
                    )}
                    <span className="ml-auto flex gap-2">
                      {p?.url && (
                        <a href={p.url} target="_blank" rel="noreferrer" className="text-xs text-brand hover:underline">
                          View ↗
                        </a>
                      )}
                      {p && (p.status === "queued" || p.status === "failed") && (
                        <form action={cancelPostAction.bind(null, p.id, `/admin/${id}`)}>
                          <button className="text-xs text-muted hover:underline">Cancel</button>
                        </form>
                      )}
                      {canPost && (
                        <form action={postNow}>
                          <input type="hidden" name="network" value={n} />
                          <SubmitButton variant="secondary" pendingText="Posting…">
                            {p?.status === "failed" ? "Retry" : "Post now"}
                          </SubmitButton>
                        </form>
                      )}
                    </span>
                    {p?.error && <p className="w-full text-xs text-red-700">{p.error}</p>}
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <h2 className="text-sm font-semibold">Social images</h2>
            <p className="text-xs text-muted">Save the form first to refresh. Click to open full size.</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {(Object.keys(SOCIAL_FORMATS) as SocialFormat[]).map((f) => {
                const src = socialImageUrl(article, f);
                return (
                  <figure key={f} className={f === "link" || f === "x" ? "col-span-2" : ""}>
                    <a href={src} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`${f} card`} loading="lazy" className="w-full rounded border border-line" />
                    </a>
                    <figcaption className="mt-1 flex items-center justify-between text-xs text-muted">
                      {SOCIAL_FORMATS[f].label}
                      <a href={`${src}&download=1`} className="text-brand hover:underline">Download</a>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-semibold">Ready-to-post captions</h2>
            {(["linkedin", "x", "instagram"] as const).map((k) => (
              <div key={k} className="mt-3 rounded-md border border-line bg-surface p-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-muted">{k === "x" ? "X" : k}</span>
                  <CopyButton text={captions[k]} />
                </div>
                <p className="whitespace-pre-wrap text-sm">{captions[k]}</p>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
