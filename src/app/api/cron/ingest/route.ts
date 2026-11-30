import { draftPending } from "@/lib/draft";
import { ingestAll } from "@/lib/ingest";
import { runAutopilot } from "@/lib/publish";
import { processSocialQueue } from "@/lib/social-queue";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Scheduled run, every 15 minutes: pick up news, draft it, let autopilot publish the strong drafts,
 * then post whatever is due on social media. Vercel Cron calls this with
 * `Authorization: Bearer $CRON_SECRET` (see vercel.json).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const ingest = await ingestAll();
  const drafts = await draftPending(8);
  const autopilot = await runAutopilot();
  const social = await processSocialQueue();
  return Response.json({
    ingest,
    drafted: drafts.length,
    drafts,
    autopilot,
    social: social.map((p) => ({ id: p.id, articleId: p.articleId, network: p.network, status: p.status, error: p.error })),
  });
}
