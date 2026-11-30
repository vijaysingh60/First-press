import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articleBySlug, relatedArticles, tagsForArticle } from "@/lib/articles";
import { renderMarkdown } from "@/lib/markdown";
import { articleUrl, socialImageUrl } from "@/lib/social";
import { categoryName, SITE } from "@/lib/site";
import { formatDate } from "@/lib/format";
import { readingTime } from "@/lib/text";
import { CategoryLabel, StoryCard } from "@/components/story-card";
import { CopyButton } from "@/components/copy-button";

type Props = { params: Promise<{ slug: string }> };

async function getPublished(slug: string) {
  const article = await articleBySlug(slug);
  return article?.status === "published" ? article : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await getPublished((await params).slug);
  if (!article) return {};
  const image = socialImageUrl(article, "link");
  return {
    title: article.headline,
    description: article.dek,
    alternates: { canonical: `/news/${article.slug}` },
    openGraph: {
      type: "article",
      title: article.headline,
      description: article.dek,
      publishedTime: article.publishedAt?.toISOString(),
      section: categoryName(article.category),
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title: article.headline, images: [image] },
  };
}

export default async function ArticlePage({ params }: Props) {
  const article = await getPublished((await params).slug);
  if (!article) notFound();
  const [tagRows, related] = await Promise.all([tagsForArticle(article.id), relatedArticles(article)]);
  const url = articleUrl(article);
  const share = encodeURIComponent(url);
  const text = encodeURIComponent(article.headline);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.headline,
    description: article.dek,
    datePublished: article.publishedAt?.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    image: [`${SITE.url}${socialImageUrl(article, "link")}`],
    author: [{ "@type": "Organization", name: article.author }],
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
    mainEntityOfPage: url,
  };

  return (
    <article className="mx-auto max-w-3xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="text-xs text-muted">
        <Link href="/" className="hover:underline">Home</Link> /{" "}
        <Link href={`/category/${article.category}`} className="hover:underline">
          {categoryName(article.category)}
        </Link>
      </nav>
      <div className="mt-4">
        <CategoryLabel slug={article.category} />
      </div>
      <h1 className="mt-2 font-display text-4xl leading-tight font-bold sm:text-5xl">{article.headline}</h1>
      <p className="mt-4 text-xl text-muted">{article.dek}</p>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-line py-3 text-sm">
        <span className="font-semibold">{article.author}</span>
        <span className="text-muted">{formatDate(article.publishedAt)}</span>
        <span className="text-muted">{readingTime(article.body)} min read</span>
        <span className="ml-auto flex items-center gap-2">
          <a className="rounded border border-line px-2 py-0.5 text-xs hover:bg-surface" target="_blank" rel="noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${share}`}>LinkedIn</a>
          <a className="rounded border border-line px-2 py-0.5 text-xs hover:bg-surface" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?url=${share}&text=${text}`}>X</a>
          <a className="rounded border border-line px-2 py-0.5 text-xs hover:bg-surface" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${text}%20${share}`}>WhatsApp</a>
          <CopyButton text={url} label="Copy link" />
        </span>
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={socialImageUrl(article, "link")}
        alt=""
        width={1200}
        height={630}
        className="mt-6 aspect-[1200/630] w-full rounded-lg border border-line"
      />

      <div className="prose-fp mt-8" dangerouslySetInnerHTML={{ __html: renderMarkdown(article.body) }} />

      {article.whyItMatters && (
        <aside className="mt-8 rounded-lg border-l-4 border-brand bg-surface p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-brand">Why it matters</p>
          <p className="mt-2">{article.whyItMatters}</p>
        </aside>
      )}

      {article.sources.length > 0 && (
        <section className="mt-8 text-sm">
          <p className="font-semibold">Sources</p>
          <ul className="mt-1 list-disc pl-5 text-muted">
            {article.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener nofollow" className="hover:underline">{s.name}</a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tagRows.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {tagRows.map((t) => (
            <li key={t.slug}>
              <Link href={`/tag/${t.slug}`} className="rounded-full border border-line px-3 py-1 text-xs hover:bg-surface">
                {t.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {related.length > 0 && (
        <section className="mt-12 border-t border-line pt-6">
          <h2 className="text-sm font-bold uppercase tracking-wider">Related stories</h2>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {related.map((a) => (
              <StoryCard key={a.id} article={a} image={false} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
