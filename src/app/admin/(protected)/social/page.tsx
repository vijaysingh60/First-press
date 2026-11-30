import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { articles, socialPosts } from "@/db/schema";
import { NETWORKS, isDryRun } from "@/lib/social-networks";
import { PostStatus } from "@/components/post-status";
import { SubmitButton } from "@/components/submit-button";
import { cancelPostAction, processQueueAction } from "../../actions";

export default async function SocialLogPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const rows = await db
    .select({ p: socialPosts, headline: articles.headline })
    .from(socialPosts)
    .innerJoin(articles, eq(articles.id, socialPosts.articleId))
    .orderBy(desc(socialPosts.scheduledFor))
    .limit(150);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Social posts</h1>
        {isDryRun() && (
          <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
            Dry run: SOCIAL_DRY_RUN is on, nothing is really posted
          </span>
        )}
        <form action={processQueueAction} className="ml-auto">
          <SubmitButton pendingText="Posting…">Post everything due now</SubmitButton>
        </form>
      </div>
      <p className="mt-1 text-sm text-muted">The scheduled job also posts due items every 15 minutes.</p>
      {msg && <p className="mt-4 rounded-md border border-line bg-surface px-3 py-2 text-sm">{msg}</p>}

      {rows.length === 0 ? (
        <p className="py-10 text-center text-muted">Nothing posted or queued yet. Publish a story to queue its posts.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line">
          {rows.map(({ p, headline }) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
              <span className="w-28 shrink-0 font-medium">{NETWORKS[p.network].label}</span>
              <PostStatus post={p} />
              <Link href={`/admin/${p.articleId}`} className="min-w-0 flex-1 truncate hover:underline">
                {headline}
              </Link>
              {p.url && (
                <a href={p.url} target="_blank" rel="noreferrer" className="text-xs text-brand hover:underline">
                  View ↗
                </a>
              )}
              {(p.status === "queued" || p.status === "failed") && (
                <form action={cancelPostAction.bind(null, p.id, "/admin/social")}>
                  <button className="text-xs text-muted hover:underline">Cancel</button>
                </form>
              )}
              {p.error && <p className="w-full pl-31 text-xs text-red-700">{p.error}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
