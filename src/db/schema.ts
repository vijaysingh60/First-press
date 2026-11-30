import { sql } from "drizzle-orm";
import {
  integer,
  primaryKey,
  sqliteTable,
  text,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

/** Card data used by the social image templates. All fields optional. */
export type CardData = {
  kicker?: string | null;
  bigNumber?: string | null;
  company?: string | null;
  round?: string | null;
  investors?: string | null;
  person?: string | null;
  role?: string | null;
  quote?: string | null;
  quoteBy?: string | null;
};

export type Captions = {
  linkedin: string;
  x: string;
  instagram: string;
};

export type SourceLink = { name: string; url: string };

/** Raw items picked up from RSS feeds or the "Submit your news" form. */
export const feedItems = sqliteTable(
  "feed_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sourceId: text("source_id").notNull(),
    sourceName: text("source_name").notNull(),
    url: text("url").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    content: text("content").notNull().default(""),
    publishedAt: integer("published_at", { mode: "timestamp" }),
    fetchedAt: integer("fetched_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    articleId: integer("article_id"),
  },
  (t) => [index("feed_items_article_idx").on(t.articleId)],
);

/**
 * One article per news event. Lifecycle:
 * pending (picked up, not drafted) -> draft (AI draft ready for an editor)
 * -> published | rejected. Low-relevance drafts land in "skipped".
 */
export const articles = sqliteTable(
  "articles",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    status: text("status", {
      enum: ["pending", "draft", "published", "rejected", "skipped"],
    })
      .notNull()
      .default("pending"),
    clusterKey: text("cluster_key").notNull().default(""),
    headline: text("headline").notNull(),
    dek: text("dek").notNull().default(""),
    body: text("body").notNull().default(""),
    whyItMatters: text("why_it_matters").notNull().default(""),
    category: text("category").notNull().default("startups"),
    storyType: text("story_type", {
      enum: ["news", "funding", "people", "campaign", "opinion", "data"],
    })
      .notNull()
      .default("news"),
    score: integer("score").notNull().default(0),
    card: text("card", { mode: "json" }).$type<CardData>().notNull().default({}),
    captions: text("captions", { mode: "json" }).$type<Captions | null>(),
    sources: text("sources", { mode: "json" })
      .$type<SourceLink[]>()
      .notNull()
      .default([]),
    author: text("author").notNull().default("FirstPress Desk"),
    draftedBy: text("drafted_by").notNull().default("none"),
    draftError: text("draft_error"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    publishedAt: integer("published_at", { mode: "timestamp" }),
    /** "editor" or "autopilot": who put the story live. */
    publishedBy: text("published_by"),
  },
  (t) => [
    index("articles_status_idx").on(t.status, t.publishedAt),
    index("articles_category_idx").on(t.category, t.publishedAt),
  ],
);

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["company", "person", "topic"] })
    .notNull()
    .default("topic"),
});

export const articleTags = sqliteTable(
  "article_tags",
  {
    articleId: integer("article_id").notNull(),
    tagId: integer("tag_id").notNull(),
  },
  (t) => [primaryKey({ columns: [t.articleId, t.tagId] })],
);

export const SOCIAL_NETWORKS = ["instagram", "facebook", "linkedin", "x"] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

/**
 * One row per story per network. Lifecycle:
 * queued (waiting for its slot) -> posting -> posted | failed; or cancelled.
 */
export const socialPosts = sqliteTable(
  "social_posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    articleId: integer("article_id").notNull(),
    network: text("network", { enum: SOCIAL_NETWORKS }).notNull(),
    status: text("status", { enum: ["queued", "posting", "posted", "failed", "cancelled"] })
      .notNull()
      .default("queued"),
    scheduledFor: integer("scheduled_for", { mode: "timestamp" }).notNull(),
    attempts: integer("attempts").notNull().default(0),
    externalId: text("external_id"),
    url: text("url"),
    error: text("error"),
    dryRun: integer("dry_run", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    postedAt: integer("posted_at", { mode: "timestamp" }),
  },
  (t) => [
    uniqueIndex("social_posts_article_network_idx").on(t.articleId, t.network),
    index("social_posts_due_idx").on(t.status, t.scheduledFor),
  ],
);

/** Small key/value store for editor-controlled settings (autopilot etc.). */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export type Article = typeof articles.$inferSelect;
export type SocialPost = typeof socialPosts.$inferSelect;
export type FeedItem = typeof feedItems.$inferSelect;
export type Tag = typeof tags.$inferSelect;
