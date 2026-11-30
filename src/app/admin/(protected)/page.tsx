import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { categoryName } from "@/lib/site";
import { draftPendingAction, runPipelineAction } from "../actions";
import { SubmitButton } from "@/components/submit-button";
import { timeAgo } from "@/lib/format";

const TABS = [
  { status: "draft", label: "Ready for review" },
  { status: "pending", label: "Not drafted yet" },
  { status: "published", label: "Published" },
  { status: "skipped", label: "Low relevance" },
  { status: "rejected", label: "Rejected" },
] as const;
type Status = (typeof TABS)[number]["status"];

export default async function QueuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; msg?: string }>;
}) {
  const { status: raw, msg } = await searchParams;
  const status: Status = TABS.some((t) => t.status === raw) ? (raw as Status) : "draft";

  const counts = Object.fromEntries(
    (
      await db
        .select({ status: articles.status, n: sql<number>`count(*)` })
        .from(articles)
        .groupBy(articles.status)
    ).map((r) => [r.status, r.n]),
  );

  const rows = await db
    .select({
      a: articles,
      // Fully qualified: drizzle renders bare column names inside sql``, which would be ambiguous here.
      sourceCount: sql<number>`(select count(*) from "feed_items" fi where fi."article_id" = "articles"."id")`,
    })
    .from(articles)
    .where(eq(articles.status, status))
    .orderBy(
      ...(status === "published"
        ? [desc(articles.publishedAt)]
        : status === "pending"
          ? [desc(articles.createdAt)]
          : [desc(articles.score), desc(articles.createdAt)]),
    )
    .limit(100);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Story queue</h1>
        <div className="ml-auto flex gap-2">
          <form action={draftPendingAction}>
            <SubmitButton variant="secondary" pendingText="Drafting…">
              Draft 10 pending
            </SubmitButton>
          </form>
          <form action={runPipelineAction}>
            <SubmitButton pendingText="Picking up news…">Pick up news now</SubmitButton>
          </form>
        </div>
      </div>
      {msg && (
        <p className="mt-4 rounded-md border border-line bg-surface px-3 py-2 text-sm">{msg}</p>
      )}

      <nav className="mt-6 flex flex-wrap gap-1 border-b border-line">
        {TABS.map((t) => (
          <Link
            key={t.status}
            href={`/admin?status=${t.status}`}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${
              t.status === status ? "border-brand font-semibold" : "border-transparent text-muted"
            }`}
          >
            {t.label} <span className="text-muted">({counts[t.status] ?? 0})</span>
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="py-10 text-center text-muted">Nothing here.</p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map(({ a, sourceCount }) => (
            <li key={a.id} className="flex items-start gap-4 py-3">
              <ScoreBadge score={a.score} drafted={a.status !== "pending"} />
              <div className="min-w-0 flex-1">
                <Link href={`/admin/${a.id}`} className="font-medium hover:underline">
                  {a.headline}
                </Link>
                <p className="mt-0.5 text-xs text-muted">
                  {categoryName(a.category)} · {a.storyType} · {sourceCount} source
                  {sourceCount === 1 ? "" : "s"} · {a.sources[0]?.name ?? "—"} · picked up{" "}
                  {timeAgo(a.createdAt)}
                  {a.publishedBy === "autopilot" && (
                    <span className="ml-2 rounded bg-violet-100 px-1.5 py-0.5 text-violet-900">autopilot</span>
                  )}
                  {a.draftedBy === "fallback" && (
                    <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">
                      needs rewrite
                    </span>
                  )}
                </p>
              </div>
              {a.status === "published" && (
                <Link href={`/news/${a.slug}`} target="_blank" className="text-sm text-brand hover:underline">
                  View ↗
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ScoreBadge({ score, drafted }: { score: number; drafted: boolean }) {
  const tone = !drafted
    ? "bg-surface text-muted"
    : score >= 70
      ? "bg-emerald-100 text-emerald-900"
      : score >= 45
        ? "bg-sky-100 text-sky-900"
        : "bg-zinc-100 text-zinc-700";
  return (
    <span
      title="Relevance score from the AI draft"
      className={`mt-0.5 w-10 shrink-0 rounded px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums ${tone}`}
    >
      {drafted ? score : "–"}
    </span>
  );
}
