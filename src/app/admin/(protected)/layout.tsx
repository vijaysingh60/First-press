import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { logoutAction } from "../actions";

export const metadata: Metadata = { title: "Editor desk", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
          <Link href="/admin" className="font-display text-xl font-extrabold tracking-tight">
            First<span className="text-brand">Press</span>{" "}
            <span className="font-sans text-sm font-medium text-muted">Desk</span>
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link href="/admin?status=draft" className="hover:underline">Queue</Link>
            <Link href="/admin?status=published" className="hover:underline">Published</Link>
            <Link href="/admin/social" className="hover:underline">Social</Link>
            <Link href="/admin/settings" className="hover:underline">Autopilot</Link>
            <Link href="/" className="hover:underline" target="_blank">View site ↗</Link>
          </nav>
          <form action={logoutAction} className="ml-auto">
            <button className="text-sm text-muted hover:underline">Log out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
