/**
 * Adds clearly fictional sample stories so every page and social card
 * template can be seen before real news is published.
 *   npm run seed           # add/refresh samples
 *   npm run seed -- clear  # remove samples only
 */
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { articles, articleTags } from "@/db/schema";
import { setArticleTags } from "@/lib/tags";

type Sample = Omit<typeof articles.$inferInsert, "slug" | "status"> & {
  tags: { name: string; kind: "company" | "person" | "topic" }[];
};

const SAMPLE_NOTE = "\n\n_This is a fictional sample story created by `npm run seed`._";

const samples: Sample[] = [
  {
    headline: "Acme Grocer raises $18M Series B to take 15-minute delivery to tier-2 cities",
    dek: "The Bengaluru-based quick-commerce startup will use the round to open 120 dark stores across eight new cities.",
    body: "Acme Grocer, a fictional quick-commerce startup, has raised $18 million in a Series B round led by Sample Ventures, with participation from existing investors.\n\nThe company plans to open 120 dark stores across eight tier-2 cities over the next 12 months and expand its private-label range.\n\nFounded in 2023, Acme Grocer says it now processes 40,000 orders a day.",
    whyItMatters: "Quick commerce is moving beyond metros; tier-2 economics will decide which players survive.",
    category: "funding",
    storyType: "funding",
    score: 88,
    card: { kicker: "Series B", bigNumber: "$18M", company: "Acme Grocer", round: "Series B", investors: "Sample Ventures" },
    tags: [{ name: "Acme Grocer", kind: "company" }, { name: "Sample Ventures", kind: "company" }, { name: "Quick commerce", kind: "topic" }],
  },
  {
    headline: "Priya Raman joins Northwind Foods as Chief Marketing Officer",
    dek: "Raman moves from a decade in beverage marketing to lead brand and growth at the D2C snacks maker.",
    body: "Northwind Foods, a fictional D2C snacks brand, has appointed Priya Raman as Chief Marketing Officer.\n\nRaman will lead brand, performance marketing and retail activation as the company prepares a national modern-trade rollout.",
    whyItMatters: "D2C brands moving into offline retail are hiring CMOs with FMCG distribution experience.",
    category: "people",
    storyType: "people",
    score: 72,
    card: { kicker: "New CMO", person: "Priya Raman", role: "CMO, Northwind Foods" },
    tags: [{ name: "Priya Raman", kind: "person" }, { name: "Northwind Foods", kind: "company" }],
  },
  {
    headline: "Bluebird Bank's monsoon film turns rain delays into a savings habit",
    dek: "The two-minute spot by agency Kite & Co. nudges commuters to round up spends into a 'rainy day' pot.",
    body: "Fictional lender Bluebird Bank has launched a monsoon campaign built around a simple insight: commuters lose time to rain, so why not save while they wait?\n\nThe film, created by Kite & Co., runs across OTT, YouTube and metro station screens.",
    whyItMatters: "Fintech brands are leaning on everyday behaviour, not features, to sell savings products.",
    category: "campaigns",
    storyType: "campaign",
    score: 64,
    card: { kicker: "Campaign", company: "Bluebird Bank" },
    tags: [{ name: "Bluebird Bank", kind: "company" }, { name: "Kite & Co.", kind: "company" }],
  },
  {
    headline: "Founders should stop buying reach and start earning trust",
    dek: "A sample Founder Voice column on why early-stage brands overspend on paid social.",
    body: "Most seed-stage brands I meet spend more than half their marketing budget on paid social before they have a single repeat customer.\n\nThe fix is not a better ad. It is a product people talk about, and a reason for them to.",
    whyItMatters: "",
    category: "opinion",
    storyType: "opinion",
    score: 55,
    card: { kicker: "Founder Voice", quote: "Paid reach is rented. Trust is the only channel you own.", quoteBy: "Sample Founder, Example Co." },
    tags: [{ name: "Brand building", kind: "topic" }],
  },
  {
    headline: "Example Analytics launches AI attribution tool for mid-size D2C brands",
    dek: "The martech startup says its model reconciles platform-reported conversions with actual orders.",
    body: "Example Analytics, a fictional martech startup, has launched an attribution product aimed at D2C brands spending between ₹10 lakh and ₹1 crore a month on ads.\n\nThe tool connects ad platforms with order data to show which channels drive repeat purchases.",
    whyItMatters: "Attribution is the biggest blind spot for brands after privacy changes reduced tracking.",
    category: "martech",
    storyType: "news",
    score: 70,
    card: { kicker: "Launch" },
    tags: [{ name: "Example Analytics", kind: "company" }, { name: "Attribution", kind: "topic" }],
  },
  {
    headline: "Survey: 6 in 10 marketers plan to cut agency retainers next year",
    dek: "A fictional industry survey of 400 brand marketers points to more in-house creative and project-based work.",
    body: "A sample survey of 400 marketers found 61% expect to reduce agency retainers next year, shifting budget to in-house teams and project fees.",
    whyItMatters: "Agencies will need productised offers and outcome-based pricing.",
    category: "reports",
    storyType: "data",
    score: 60,
    card: { kicker: "Report" },
    tags: [{ name: "Agencies", kind: "topic" }],
  },
];

async function main() {
  const existing = await db
    .select({ id: articles.id })
    .from(articles)
    .where(eq(articles.draftedBy, "seed"));
  if (existing.length) {
    const ids = existing.map((e) => e.id);
    await db.delete(articleTags).where(inArray(articleTags.articleId, ids));
    await db.delete(articles).where(inArray(articles.id, ids));
  }
  if (process.argv[2] === "clear") {
    console.log(`Removed ${existing.length} sample stories.`);
    return;
  }

  const now = Date.now();
  for (const [i, s] of samples.entries()) {
    const { tags, ...rest } = s;
    const publishedAt = new Date(now - i * 47 * 60_000);
    const [row] = await db
      .insert(articles)
      .values({
        ...rest,
        body: rest.body + SAMPLE_NOTE,
        slug: `sample-${i + 1}`,
        status: "published",
        author: "FirstPress Desk",
        draftedBy: "seed",
        publishedAt,
        createdAt: publishedAt,
        updatedAt: publishedAt,
        sources: [{ name: "Sample source", url: "https://example.com" }],
        captions: {
          linkedin: `${rest.headline}\n\n${rest.dek}\n\n#startups #marketing`,
          x: `${rest.headline} #startups`,
          instagram: `${rest.headline}\n\n${rest.dek}\n\nLink in bio.\n\n#startups #marketing #india`,
        },
      })
      .returning({ id: articles.id });
    await setArticleTags(row.id, tags);
  }
  console.log(`Added ${samples.length} sample stories. Remove them with: npm run seed -- clear`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
