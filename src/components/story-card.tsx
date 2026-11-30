import Link from "next/link";
import type { Article } from "@/db/schema";
import { categoryName, CATEGORY_COLORS } from "@/lib/site";
import { socialImageUrl } from "@/lib/social";
import { timeAgo } from "@/lib/format";

export function CategoryLabel({ slug }: { slug: string }) {
  return (
    <Link
      href={`/category/${slug}`}
      className="text-xs font-bold uppercase tracking-wider"
      style={{ color: CATEGORY_COLORS[slug] ?? "var(--brand)" }}
    >
      {categoryName(slug)}
    </Link>
  );
}

/** Large lead story with the generated card as its image. */
export function LeadStory({ article }: { article: Article }) {
  return (
    <article className="grid gap-5 md:grid-cols-2">
      <Link href={`/news/${article.slug}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={socialImageUrl(article, "link")}
          alt=""
          width={1200}
          height={630}
          className="aspect-[1200/630] w-full rounded-lg border border-line object-cover"
        />
      </Link>
      <div>
        <CategoryLabel slug={article.category} />
        <h2 className="mt-2 font-display text-3xl leading-tight font-bold sm:text-4xl">
          <Link href={`/news/${article.slug}`} className="hover:underline">
            {article.headline}
          </Link>
        </h2>
        <p className="mt-3 text-lg text-muted">{article.dek}</p>
        <p className="mt-3 text-xs text-muted">
          {article.author} · {timeAgo(article.publishedAt)}
        </p>
      </div>
    </article>
  );
}

export function StoryCard({ article, image = true }: { article: Article; image?: boolean }) {
  return (
    <article>
      {image && (
        <Link href={`/news/${article.slug}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={socialImageUrl(article, "link")}
            alt=""
            width={1200}
            height={630}
            loading="lazy"
            className="mb-3 aspect-[1200/630] w-full rounded-md border border-line object-cover"
          />
        </Link>
      )}
      <CategoryLabel slug={article.category} />
      <h3 className="mt-1 font-display text-xl leading-snug font-bold">
        <Link href={`/news/${article.slug}`} className="hover:underline">
          {article.headline}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{article.dek}</p>
      <p className="mt-1.5 text-xs text-muted">{timeAgo(article.publishedAt)}</p>
    </article>
  );
}

export function StoryRow({ article }: { article: Article }) {
  return (
    <article className="flex gap-4 border-b border-line py-4 last:border-0">
      <div className="min-w-0 flex-1">
        <CategoryLabel slug={article.category} />
        <h3 className="mt-1 font-display text-lg leading-snug font-bold">
          <Link href={`/news/${article.slug}`} className="hover:underline">
            {article.headline}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{article.dek}</p>
        <p className="mt-1 text-xs text-muted">{timeAgo(article.publishedAt)}</p>
      </div>
      <Link href={`/news/${article.slug}`} className="hidden w-40 shrink-0 sm:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={socialImageUrl(article, "link")}
          alt=""
          width={1200}
          height={630}
          loading="lazy"
          className="aspect-[1200/630] w-full rounded border border-line object-cover"
        />
      </Link>
    </article>
  );
}

export function TrendingList({ articles }: { articles: Article[] }) {
  if (!articles.length) return null;
  return (
    <section>
      <h2 className="border-b-2 border-ink pb-1 text-sm font-bold uppercase tracking-wider">Trending</h2>
      <ol className="mt-2">
        {articles.map((a, i) => (
          <li key={a.id} className="flex gap-3 border-b border-line py-3 last:border-0">
            <span className="font-display text-3xl leading-none font-black text-brand">{i + 1}</span>
            <Link href={`/news/${a.slug}`} className="font-medium leading-snug hover:underline">
              {a.headline}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
