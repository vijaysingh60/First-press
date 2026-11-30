/**
 * Run the pipeline once from the terminal:
 *   npm run ingest            # pick up + draft up to 10 stories
 *   npm run ingest -- 25      # draft up to 25
 * Then autopilot publishes strong drafts (if on) and due social posts go out.
 */
import { ingestAll } from "@/lib/ingest";
import { draftPending } from "@/lib/draft";
import { runAutopilot } from "@/lib/publish";
import { processSocialQueue } from "@/lib/social-queue";

async function main() {
  const limit = Number(process.argv[2] ?? 10);
  console.log("Picking up news…");
  const ingest = await ingestAll();
  console.log(
    `  fetched ${ingest.fetched}, new ${ingest.inserted}, new stories ${ingest.newArticles}, merged ${ingest.mergedIntoExisting}`,
  );
  for (const e of ingest.errors) console.log(`  ! ${e.source}: ${e.error}`);

  console.log(`Drafting up to ${limit} pending stories…`);
  const drafts = await draftPending(limit);
  for (const d of drafts) {
    console.log(
      `  #${d.articleId} ${d.draftedBy} relevance=${d.relevance}${d.draftError ? ` (${d.draftError})` : ""}`,
    );
  }
  const auto = await runAutopilot();
  console.log(
    auto.enabled
      ? `Autopilot published ${auto.published.length}${auto.published.length ? `: #${auto.published.join(", #")}` : ""}`
      : "Autopilot is off (turn it on at /admin/settings).",
  );

  const social = await processSocialQueue();
  for (const p of social) {
    console.log(`  ${p.network} #${p.articleId}: ${p.status}${p.dryRun ? " (dry run)" : ""}${p.error ? ` (${p.error})` : ""}`);
  }
  console.log("Done. Review drafts at /admin.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
