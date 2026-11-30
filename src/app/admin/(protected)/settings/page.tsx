import { SOCIAL_NETWORKS } from "@/db/schema";
import { getAutopilot, STORY_TYPES } from "@/lib/settings";
import { NETWORKS, isConnected, isDryRun } from "@/lib/social-networks";
import { SubmitButton } from "@/components/submit-button";
import { saveSettingsAction } from "../../actions";

const field = "w-24 rounded-md border border-line bg-surface px-2 py-1 text-sm";
const box = "rounded-lg border border-line p-5";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const s = await getAutopilot();
  const aiReady = !!process.env.ANTHROPIC_API_KEY;

  return (
    <form action={saveSettingsAction} className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Autopilot</h1>
        <p className="mt-1 text-sm text-muted">
          Every 15 minutes FirstPress picks up news, drafts it, publishes the strong drafts and posts them to your social
          accounts. Anything below the bar waits in the queue for an editor.
        </p>
      </div>
      {msg && <p className="rounded-md border border-line bg-surface px-3 py-2 text-sm">{msg}</p>}

      <section className={box}>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="autoPublish" defaultChecked={s.autoPublish} className="mt-1" />
          <span>
            <span className="font-semibold">Publish to the website without review</span>
            <span className="block text-sm text-muted">
              Only Claude-written drafts qualify. Source excerpts (&ldquo;needs rewrite&rdquo;) and anything with a draft
              error always wait for an editor.
              {!aiReady && " No ANTHROPIC_API_KEY is set, so nothing qualifies yet."}
            </span>
          </span>
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            Minimum relevance score
            <input name="minScore" type="number" min={0} max={100} defaultValue={s.minScore} className={`${field} ml-2`} />
          </label>
          <label className="text-sm">
            At most
            <input name="maxPerDay" type="number" min={0} max={500} defaultValue={s.maxPerDay} className={`${field} mx-2`} />
            stories per 24 hours
          </label>
        </div>
        <fieldset className="mt-4">
          <legend className="text-sm">Story types autopilot may publish</legend>
          <div className="mt-2 flex flex-wrap gap-4">
            {STORY_TYPES.map((t) => (
              <label key={t} className="flex items-center gap-1.5 text-sm">
                <input type="checkbox" name={`type.${t}`} defaultChecked={s.storyTypes.includes(t)} />
                {t}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className={box}>
        <h2 className="font-semibold">
          Post published stories to {isDryRun() && <span className="font-normal text-amber-700">(dry run: nothing is really posted)</span>}
        </h2>
        <p className="text-sm text-muted">
          Applies to stories published by autopilot and by editors (editors can untick it per story).
        </p>
        <ul className="mt-3 divide-y divide-line">
          {SOCIAL_NETWORKS.map((n) => {
            const net = NETWORKS[n];
            const ok = isConnected(n);
            return (
              <li key={n} className="flex items-start gap-3 py-3">
                <input type="checkbox" name={`post.${n}`} defaultChecked={s.autoPost[n]} className="mt-1" />
                <div className="min-w-0 flex-1 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{net.label}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-xs font-semibold ${ok ? "bg-emerald-100 text-emerald-900" : "bg-zinc-100 text-zinc-700"}`}
                    >
                      {ok ? "connected" : "not connected"}
                    </span>
                  </div>
                  {!ok && (
                    <p className="mt-1 text-xs text-muted">
                      Set {net.env.map((e) => <code key={e} className="mr-1 rounded bg-surface px-1">{e}</code>)}
                      in the environment. {net.help}
                    </p>
                  )}
                  {ok && <p className="mt-1 text-xs text-muted">{net.help}</p>}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            Space posts on each network by
            <input name="gapMinutes" type="number" min={0} max={1440} defaultValue={s.gapMinutes} className={`${field} mx-2`} />
            minutes
          </label>
          <label className="text-sm">
            Quiet hours (IST): no posts from
            <input name="quietStart" type="number" min={0} max={23} defaultValue={s.quietStart} className={`${field} mx-2 w-16`} />
            to
            <input name="quietEnd" type="number" min={0} max={23} defaultValue={s.quietEnd} className={`${field} ml-2 w-16`} />
          </label>
        </div>
      </section>

      <div>
        <SubmitButton pendingText="Saving…">Save settings</SubmitButton>
      </div>
    </form>
  );
}
