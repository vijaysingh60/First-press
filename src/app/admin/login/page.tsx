import type { Metadata } from "next";
import LoginForm from "./login-form";

export const metadata: Metadata = { title: "Editor login", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-16">
      <p className="font-display text-3xl font-extrabold tracking-tight">
        First<span className="text-brand">Press</span>
      </p>
      <h1 className="mt-1 text-sm text-muted">Editor desk</h1>
      <LoginForm />
    </main>
  );
}
