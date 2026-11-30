import Link from "next/link";
import { CATEGORIES, SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-end gap-4 px-4 pt-5 pb-3">
          <Link href="/" className="font-display text-4xl font-black tracking-tight sm:text-5xl">
            First<span className="text-brand">Press</span>
          </Link>
          <div className="ml-auto hidden text-right text-xs text-muted sm:block">
            <p>{today}</p>
            <p className="italic">{SITE.tagline}</p>
          </div>
          <Link
            href="/submit"
            className="ml-auto shrink-0 rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white sm:ml-0"
          >
            Submit news
          </Link>
        </div>
        <nav className="mx-auto max-w-6xl overflow-x-auto px-4">
          <ul className="flex gap-5 whitespace-nowrap border-t border-line py-2.5 text-sm font-medium">
            <li>
              <Link href="/" className="hover:text-brand">Latest</Link>
            </li>
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="hover:text-brand">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>

      <footer className="mt-12 border-t border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
          <div>
            <p className="font-display text-2xl font-black">
              First<span className="text-brand">Press</span>
            </p>
            <p className="mt-2 text-sm text-muted">{SITE.description}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Sections</p>
            <ul className="mt-2 grid grid-cols-2 gap-1 text-sm">
              {CATEGORIES.map((c) => (
                <li key={c.slug}>
                  <Link href={`/category/${c.slug}`} className="hover:underline">{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">For founders</p>
            <p className="mt-2">
              Raised a round, launched a campaign or made a big hire?{" "}
              <Link href="/submit" className="text-brand underline">Send us your news</Link>.
            </p>
            <p className="mt-4">
              <Link href="/feed.xml" className="hover:underline">RSS feed</Link>
            </p>
          </div>
        </div>
        <p className="border-t border-line py-4 text-center text-xs text-muted">
          © {new Date().getFullYear()} {SITE.name}. Every story links to its original sources.
        </p>
      </footer>
    </>
  );
}
