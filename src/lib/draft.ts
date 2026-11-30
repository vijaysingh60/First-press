import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { articles, feedItems, type Article, type FeedItem } from "@/db/schema";
import { CATEGORY_SLUGS } from "./site";
import { setArticleTags } from "./tags";
import { truncate } from "./text";

const MODEL = "claude-opus-5-5";

/** Drafts scoring below this are parked in "skipped" instead of the queue. */
export const MIN_RELEVANCE = 35;

const DraftSchema = z.object({
  relevance: z
    .number()
    .int()
    .describe(
      "0-100. How relevant and newsworthy this is for FirstPress readers (founders, marketers, agency and brand leaders in India). Funding rounds, launches, CMO moves, notable campaigns and martech score high; generic tech, politics, stock tips, listicles and sponsored fluff score low.",
    ),
  headline: z.string().describe("Original, specific headline, max ~90 characters. No clickbait, no colons-heavy SEO style."),
  dek: z.string().describe("One-sentence standfirst under the headline, max ~200 characters."),
  body: z
    .string()
    .describe(
      "Article body in Markdown, 150-350 words, fully in your own words. Lead with the news, then context and key facts (amounts, investors, names, dates). Short paragraphs. No headings, no source copying, no invented facts or quotes.",
    ),
  whyItMatters: z.string().describe("2-3 sentences: why founders or marketers should care."),
  category: z.enum(CATEGORY_SLUGS),
  storyType: z.enum(["news", "funding", "people", "campaign", "opinion", "data"]),
  tags: z
    .array(
      z.object({
        name: z.string(),
        kind: z.enum(["company", "person", "topic"]),
      }),
    )
    .describe("3-6 tags: the companies, people and topics the story is about."),
  card: z
    .object({
      kicker: z.string().describe("2-3 word label for the social card, e.g. 'SERIES A', 'NEW CMO', 'CAMPAIGN'."),
      bigNumber: z.string().nullable().describe("Headline figure for funding/data cards, e.g. '$12M' or '₹85 Cr'. Null if none."),
      company: z.string().nullable(),
      round: z.string().nullable(),
      investors: z.string().nullable().describe("Lead investors, comma-separated, or null."),
      person: z.string().nullable(),
      role: z.string().nullable().describe("For people moves: the new role and company."),
      quote: z.string().nullable().describe("Only a quote that appears verbatim in the sources, else null."),
      quoteBy: z.string().nullable(),
    })
    .describe("Data for the social image template."),
  captions: z.object({
    linkedin: z.string().describe("LinkedIn post: 3-5 short lines, professional, ends with 2-4 hashtags. No link (added automatically)."),
    x: z.string().describe("Post for X, under 230 characters, 1-2 hashtags max. No link."),
    instagram: z.string().describe("Instagram caption: hook line, 2-3 lines of detail, 'Link in bio', then 5-8 hashtags."),
  }),
});

export type Draft = z.infer<typeof DraftSchema>;

const SYSTEM = `You are the news desk of FirstPress, a trade publication covering startups, marketing, advertising, martech and D2C, with an India-first lens and global coverage.

You receive one or more source reports about a single news event. Write an original FirstPress article from them.

Rules:
- Write everything in your own words. Never copy sentences or distinctive phrasing from the sources.
- Use only facts stated in the sources. Do not invent numbers, names, dates or quotes. If sources disagree, say so or use the most conservative figure.
- Neutral, crisp trade-press tone. Indian numbering is fine (₹ crore) when the source uses it; otherwise keep the source currency.
- If the sources are thin, write a shorter article rather than padding.
- Score relevance honestly; most general tech or political news is low relevance for this audience.`;

let client: Anthropic | null = null;
function getClient() {
  client ??= new Anthropic();
  return client;
}

function sourceBlock(items: FeedItem[]) {
  return items
    .map(
      (it, i) =>
        `<source index="${i + 1}" publisher="${it.sourceName}" url="${it.url}" published="${it.publishedAt?.toISOString() ?? "unknown"}">
<title>${it.title}</title>
<summary>${it.summary}</summary>
<content>${truncate(it.content, 4000)}</content>
</source>`,
    )
    .join("\n\n");
}

/** Ask Claude for a structured draft. Throws on API errors or refusals. */
async function draftWithClaude(items: FeedItem[]): Promise<Draft> {
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(DraftSchema) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Source reports:\n\n${sourceBlock(items)}\n\nWrite the FirstPress draft.`,
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new Error(`Model declined (${response.stop_details?.category ?? "unknown"})`);
  }
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw new Error(`No usable draft (stop_reason: ${response.stop_reason})`);
  }
  return response.parsed_output;
}

/**
 * Offline fallback when no Claude credentials are configured: keeps the
 * source headline and a short excerpt so an editor can rewrite by hand.
 */
function fallbackDraft(article: Article, items: FeedItem[]): Draft {
  const lead = items[0];
  const excerpt = truncate(lead?.summary || lead?.content || article.dek, 600);
  return {
    relevance: 50,
    headline: article.headline,
    dek: truncate(excerpt, 200),
    body: `${excerpt}\n\n_Editor: this is an unedited excerpt from the source. Rewrite it in FirstPress style before publishing._`,
    whyItMatters: "",
    category: "startups",
    storyType: "news",
    tags: [],
    card: {
      kicker: "NEWS",
      bigNumber: null,
      company: null,
      round: null,
      investors: null,
      person: null,
      role: null,
      quote: null,
      quoteBy: null,
    },
    captions: {
      linkedin: article.headline,
      x: truncate(article.headline, 230),
      instagram: `${article.headline}\n\nLink in bio.`,
    },
  };
}

let claudeUnavailable = false;

export async function draftArticle(articleId: number) {
  const article = await db.query.articles.findFirst({ where: eq(articles.id, articleId) });
  if (!article) throw new Error(`Article ${articleId} not found`);
  const items = await db
    .select()
    .from(feedItems)
    .where(eq(feedItems.articleId, articleId))
    .orderBy(asc(feedItems.publishedAt))
    .limit(6);

  let draft: Draft;
  let draftedBy = MODEL;
  let draftError: string | null = null;
  try {
    if (claudeUnavailable) throw new Error("No Claude credentials configured");
    draft = await draftWithClaude(items);
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || /api.?key|credentials/i.test(String(err))) {
      claudeUnavailable = true;
    }
    draftError = err instanceof Error ? err.message : String(err);
    draft = fallbackDraft(article, items);
    draftedBy = "fallback";
  }

  const relevance = Math.max(0, Math.min(100, Math.round(draft.relevance)));
  await db
    .update(articles)
    .set({
      status: draftedBy !== "fallback" && relevance < MIN_RELEVANCE ? "skipped" : "draft",
      headline: draft.headline,
      dek: draft.dek,
      body: draft.body,
      whyItMatters: draft.whyItMatters,
      category: draft.category,
      storyType: draft.storyType,
      score: relevance,
      card: draft.card,
      captions: draft.captions,
      sources: dedupeSources(items.map((i) => ({ name: i.sourceName, url: i.url }))),
      draftedBy,
      draftError,
      updatedAt: new Date(),
    })
    .where(eq(articles.id, articleId));
  await setArticleTags(articleId, draft.tags);
  return { articleId, draftedBy, relevance, draftError };
}

function dedupeSources(list: { name: string; url: string }[]) {
  const seen = new Set<string>();
  return list.filter((s) => (seen.has(s.url) ? false : (seen.add(s.url), true)));
}

/** Draft the newest pending articles, a few at a time. */
export async function draftPending(limit = 10, concurrency = 3) {
  const pending = await db
    .select({ id: articles.id })
    .from(articles)
    .where(eq(articles.status, "pending"))
    .orderBy(desc(articles.createdAt))
    .limit(limit);

  const results: Awaited<ReturnType<typeof draftArticle>>[] = [];
  for (let i = 0; i < pending.length; i += concurrency) {
    const batch = pending.slice(i, i + concurrency);
    results.push(...(await Promise.all(batch.map((p) => draftArticle(p.id)))));
  }
  return results;
}
