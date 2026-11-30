"use server";

import { db } from "@/db";
import { feedItems } from "@/db/schema";
import { clusterItems } from "@/lib/ingest";

export type SubmitState = { ok: boolean; message: string } | null;

/**
 * "Submit your news": founders and PR teams send announcements. Each one
 * becomes a pending story in the editor queue, like any feed item.
 * TODO before launch: rate limiting and a CAPTCHA.
 */
export async function submitNewsAction(_prev: SubmitState, form: FormData): Promise<SubmitState> {
  const get = (k: string) => String(form.get(k) ?? "").trim();
  if (get("website")) return { ok: true, message: "Thanks!" }; // honeypot

  const title = get("title");
  const details = get("details");
  const company = get("company");
  const name = get("name");
  const email = get("email");
  const link = get("link");

  if (title.length < 10) return { ok: false, message: "Please add a headline of at least 10 characters." };
  if (details.length < 80) return { ok: false, message: "Please give us at least a few sentences of detail." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, message: "Please enter a valid email so our desk can verify." };
  if (link && !/^https?:\/\//i.test(link)) return { ok: false, message: "Links must start with http:// or https://" };

  const [item] = await db
    .insert(feedItems)
    .values({
      sourceId: "submission",
      sourceName: `Submission: ${company || name}`,
      // Unique key for the submission; the public link (if any) is kept in the content.
      url: link ? `${link}#submission-${Date.now()}` : `submission:${Date.now()}`,
      title,
      summary: details.slice(0, 1200),
      content: [
        details,
        `Company: ${company || "n/a"}`,
        `Submitted by: ${name || "n/a"} <${email}>`,
        link ? `Link: ${link}` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
      publishedAt: new Date(),
    })
    .returning({ id: feedItems.id });
  await clusterItems([item.id]);

  return {
    ok: true,
    message: "Received. Our desk verifies every submission before publishing; we'll email you if we need more.",
  };
}
