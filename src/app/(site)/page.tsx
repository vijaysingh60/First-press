import Link from "next/link";
import { latestPublished, trending } from "@/lib/articles";
import { CATEGORIES } from "@/lib/site";
import { LeadStory, StoryCard, StoryRow, TrendingList } from "@/components/story-card";
import type { Article } from "@/db/schema";

export default async function HomePage() {
  const [latest, hot] = await Promise.all([latestPublished(60), trending(5)]);

  if (!latest.length) {
    return (
      <div className="py-20 text-center">
        <h1 className="font-display text-3xl font-bold">No stories published yet</h1>
        <p className="mt-2 text-muted">
          Pick up news and publish from the <Link href="/admin" className="text-brand underline">editor desk</Link>,
          or run <code>npm run seed</code> for sample stories.
        </p>
      </div>
    );
  }

  // Each story appears once on the homepage.
  const shown = new Set<number>();
  const take = (list: Article[], n: number) => {
    const out = list.filter((a) => !shown.has(a.id)).slice(0, n);
    out.forEach((a) => shown.add(a.id));
    return out;
  };

  const [lead] = take(latest, 1);
  const secondary = take(latest, 3);
  const river = take(latest, 10);
  const sections = CATEGORIES.map((c) => ({
    ...c,
    stories: take(
      latest.filter((a) => a.category === c.slug),
      3,
    ),
  })).filter((s) => s.stories.length);

  return (
    <div className="flex flex-col gap-10">
      <h1 className="sr-only">FirstPress: startup and marketing news</h1>
      <LeadStory article={lead} />

      {secondary.length > 0 && (
        <div className="grid gap-6 border-t border-line pt-8 sm:grid-cols-3">
          {secondary.map((a) => (
            <StoryCard key={a.id} article={a} />
          ))}
        </div>
      )}

      <div className="grid gap-10 border-t border-line pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <h2 className="border-b-2 border-ink pb-1 text-sm font-bold uppercase tracking-wider">Latest</h2>
          {river.map((a) => (
            <StoryRow key={a.id} article={a} />
          ))}
        </section>
        <aside className="flex flex-col gap-8">
          <TrendingList articles={hot} />
          <section className="rounded-lg bg-ink p-5 text-paper">
            <p className="font-display text-xl font-bold">Get your first press.</p>
            <p className="mt-2 text-sm opacity-80">
              Raised a round, launched a campaign or hired a CMO? Tell our desk.
            </p>
            <Link href="/submit" className="mt-4 inline-block rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">
              Submit your news
            </Link>
          </section>
        </aside>
      </div>

      {sections.map((s) => (
        <section key={s.slug} className="border-t border-line pt-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-bold">{s.name}</h2>
            <Link href={`/category/${s.slug}`} className="text-sm text-brand hover:underline">
              More {s.name} →
            </Link>
          </div>
          <div className="mt-4 grid gap-6 sm:grid-cols-3">
            {s.stories.map((a) => (
              <StoryCard key={a.id} article={a} image={false} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
