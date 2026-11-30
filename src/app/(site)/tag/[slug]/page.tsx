import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tagWithArticles } from "@/lib/articles";
import { StoryRow } from "@/components/story-card";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await tagWithArticles((await params).slug);
  return data ? { title: data.tag.name, description: `All FirstPress coverage of ${data.tag.name}.` } : {};
}

const KIND_LABEL = { company: "Company", person: "Person", topic: "Topic" } as const;

export default async function TagPage({ params }: Props) {
  const data = await tagWithArticles((await params).slug);
  if (!data) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">{KIND_LABEL[data.tag.kind]}</p>
      <h1 className="font-display text-4xl font-bold">{data.tag.name}</h1>
      <p className="mt-1 text-muted">
        {data.articles.length} {data.articles.length === 1 ? "story" : "stories"} on FirstPress
      </p>
      <div className="mt-6">
        {data.articles.map((a) => (
          <StoryRow key={a.id} article={a} />
        ))}
      </div>
    </div>
  );
}
