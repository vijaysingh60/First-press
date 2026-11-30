"use client";

import { useActionState } from "react";
import { submitNewsAction, type SubmitState } from "./actions";

const field = "w-full rounded-md border border-line bg-surface px-3 py-2";
const label = "mb-1 block text-sm font-medium";

export default function SubmitForm() {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitNewsAction, null);

  if (state?.ok) {
    return <p className="mt-8 rounded-lg border border-line bg-surface p-5">{state.message}</p>;
  }

  return (
    <form action={action} className="mt-8 flex flex-col gap-4">
      <div>
        <label className={label} htmlFor="title">Headline</label>
        <input id="title" name="title" required placeholder="Acme raises $5M Series A led by…" className={field} />
      </div>
      <div>
        <label className={label} htmlFor="details">The details</label>
        <textarea
          id="details"
          name="details"
          required
          rows={7}
          placeholder="What happened, amounts, investors or partners, names and roles, dates, and why it matters."
          className={field}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="company">Company</label>
          <input id="company" name="company" className={field} />
        </div>
        <div>
          <label className={label} htmlFor="link">Press release or announcement link</label>
          <input id="link" name="link" type="url" placeholder="https://" className={field} />
        </div>
        <div>
          <label className={label} htmlFor="name">Your name</label>
          <input id="name" name="name" className={field} />
        </div>
        <div>
          <label className={label} htmlFor="email">Work email (not published)</label>
          <input id="email" name="email" type="email" required className={field} />
        </div>
      </div>
      {/* Honeypot: hidden from people, filled by bots */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {state && !state.ok && <p className="text-sm text-red-600">{state.message}</p>}
      <button
        disabled={pending}
        className="self-start rounded-full bg-brand px-6 py-2.5 font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send to the desk"}
      </button>
    </form>
  );
}
