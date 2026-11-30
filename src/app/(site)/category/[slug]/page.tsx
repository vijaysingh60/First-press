import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { countPublishedInCategory, publishedInCategory } from "@/lib/articles";
import { CATEGORIES } from "@/lib/site";
import { StoryRow } from "@/components/story-card";

const PER_PAGE = 20;
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cat = CATEGORIES.find((c) => c.slug === slug);
  return cat ? { title: cat.name, description: cat.blurb, alternates: { canonical: `/category/${cat.slug}` } } : {};
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const cat = CATEGORIES.find((c) => c.slug === slug);
  if (!cat) notFound();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [stories, total] = await Promise.all([
    publishedInCategory(slug, PER_PAGE, (page - 1) * PER_PAGE),
    countPublishedInCategory(slug),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-4xl font-bold">{cat.name}</h1>
      <p className="mt-1 text-muted">{cat.blurb}</p>
      <div className="mt-6">
        {stories.length ? (
          stories.map((a) => <StoryRow key={a.id} article={a} />)
        ) : (
          <p className="py-10 text-muted">No {cat.name} stories yet.</p>
        )}
      </div>
      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={`?page=${page - 1}`} className="text-brand">← Newer</Link> : <span />}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages ? <Link href={`?page=${page + 1}`} className="text-brand">Older →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
